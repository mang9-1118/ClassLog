// 학생 계정 생성·코드 재발급·퇴원·복귀. 계정 생성은 service_role이 필요해서 브라우저가 아닌 여기서 한다.
// 생성은 원장만, 재발급·퇴원·복귀는 원장·선생님이 할 수 있다.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // 0 O 1 I L 제외. gen_code()와 같은 문자
// lib/studentCode.ts의 codeToEmail과 같아야 학생이 코드로 로그인할 수 있다
const EMAIL_DOMAIN = 'student.classlog.invalid'
const BAN_FOREVER = '876000h'

const genCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => ALPHABET[b % ALPHABET.length]).join('')
const codeToEmail = (code: string) => `${code.toLowerCase()}@${EMAIL_DOMAIN}`

interface NewStudent {
  name: string
  age?: number | null
  school?: string | null
  subjects?: string[]
}

type Body =
  | { action: 'create'; academy_id: string; students: NewStudent[] }
  | { action: 'reissue' | 'retire' | 'restore'; academy_id: string; student_id: string }

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  const token = req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
  const { data: auth } = await admin.auth.getUser(token)
  if (!auth.user) return json({ error: '로그인이 필요합니다' }, 401)

  const body = (await req.json()) as Body
  const { data: me } = await admin
    .from('academy_members')
    .select('role, academies!inner(status)')
    .eq('academy_id', body.academy_id)
    .eq('user_id', auth.user.id)
    .in('role', ['owner', 'teacher'])
    .eq('academies.status', 'approved') // 승인 전 학원은 학생을 만들 수 없다
    .maybeSingle()
  if (!me) return json({ error: '권한이 없습니다' }, 403)

  if (body.action === 'create') {
    if (me.role !== 'owner') return json({ error: '학생 추가는 원장만 할 수 있습니다' }, 403)
    const students = (body.students ?? []).map((s) => ({ ...s, name: s.name?.trim() ?? '' })).filter((s) => s.name)
    if (students.length === 0 || students.length > 100) return json({ error: '학생을 1~100명 입력해 주세요' }, 400)
    const created = []
    for (const student of students) {
      const result = await createStudent(body.academy_id, student)
      if ('error' in result) return json({ error: `${student.name}: ${result.error}`, created }, 500)
      created.push(result)
    }
    return json({ created })
  }

  // 대상이 이 학원의 학생인지 확인
  const { data: target } = await admin
    .from('academy_members')
    .select('user_id')
    .eq('academy_id', body.academy_id)
    .eq('user_id', body.student_id)
    .eq('role', 'student')
    .maybeSingle()
  if (!target) return json({ error: '학생을 찾을 수 없습니다' }, 404)

  if (body.action === 'retire') {
    const { error } = await admin.auth.admin.updateUserById(body.student_id, { ban_duration: BAN_FOREVER })
    if (error) return json({ error: error.message }, 500)
    await admin.from('academy_members').update({ left_at: new Date().toISOString() })
      .eq('academy_id', body.academy_id).eq('user_id', body.student_id)
    return json({ ok: true })
  }

  if (body.action === 'restore') {
    await admin.auth.admin.updateUserById(body.student_id, { ban_duration: 'none' })
    await admin.from('academy_members').update({ left_at: null })
      .eq('academy_id', body.academy_id).eq('user_id', body.student_id)
  }

  // reissue, restore: 새 코드 발급 → 이전 코드는 즉시 무효
  let lastError = ''
  for (let i = 0; i < 5; i++) {
    const code = genCode()
    const { error } = await admin.auth.admin.updateUserById(body.student_id, {
      email: codeToEmail(code), password: code, email_confirm: true,
    })
    if (error) { lastError = error.message; continue } // 코드 충돌(이미 있는 이메일)이면 다시 뽑는다
    await admin.from('student_codes').upsert({ academy_id: body.academy_id, student_id: body.student_id, code })
    return json({ code })
  }
  return json({ error: lastError }, 500)
})

async function createStudent(academyId: string, { name, age, school, subjects }: NewStudent) {
  let lastError = ''
  for (let i = 0; i < 5; i++) {
    const code = genCode()
    const { data, error } = await admin.auth.admin.createUser({
      email: codeToEmail(code), password: code, email_confirm: true, user_metadata: { name },
    })
    if (error) { lastError = error.message; continue } // 코드 충돌이면 다시 뽑는다
    const id = data.user.id
    const steps = [
      () => admin.from('academy_members').insert({ academy_id: academyId, user_id: id, role: 'student', name }),
      () => admin.from('student_codes').insert({ academy_id: academyId, student_id: id, code }),
      () =>
        admin.from('student_profiles').insert({
          academy_id: academyId,
          student_id: id,
          age: age ?? null,
          school: school?.trim() || null,
          subjects: (subjects ?? []).map((x) => x.trim()).filter(Boolean),
        }),
    ]
    for (const step of steps) {
      const { error: e } = await step()
      if (e) {
        await admin.auth.admin.deleteUser(id) // 멤버·코드·프로필은 FK cascade로 함께 지워진다
        return { error: e.message }
      }
    }
    return { student_id: id, name, code }
  }
  return { error: lastError }
}
