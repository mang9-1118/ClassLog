// Edge Function student-accounts 통합 테스트. 실제 프로젝트에 계정을 만들고 끝나면 지운다.
// 실행: node --env-file=.env.local supabase/tests/student-accounts.test.mjs
import { createClient } from '@supabase/supabase-js'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY
const client = () => createClient(url, key, { auth: { persistSession: false } })
const codeToEmail = (code) => `${code.toLowerCase()}@student.classlog.invalid` // src/lib/studentCode.ts와 같음
const tag = Date.now()
const academyIds = []
const userIds = []

async function owner(label) {
  const c = client()
  const { data, error } = await c.auth.signUp({ email: `owner-${label}-${tag}@test.classlog.invalid`, password: 'test-password-1' })
  assert.ifError(error)
  assert.ok(data.session, '이메일 인증이 꺼져 있어야 가입 즉시 세션이 생긴다')
  userIds.push(data.user.id)
  const { data: aid, error: e2 } = await c.rpc('create_academy', { p_academy_name: `테스트${label}`, p_owner_name: `원장${label}` })
  assert.ifError(e2)
  academyIds.push(aid)
  return { c, aid }
}

const call = (c, body) => c.functions.invoke('student-accounts', { body })
const canLogin = async (code) => !(await client().auth.signInWithPassword({ email: codeToEmail(code), password: code })).error

try {
  const A = await owner('A')
  const B = await owner('B')

  const { data: cls } = await A.c.from('classes').insert({ academy_id: A.aid, name: '수학' }).select().single()

  const { data: created, error } = await call(A.c, { action: 'create', academy_id: A.aid, class_id: cls.id, names: ['김학생', ' 이학생 ', ''] })
  assert.ifError(error)
  assert.equal(created.created.length, 2, '빈 줄은 빼고 2명 생성')
  userIds.push(...created.created.map((s) => s.student_id))
  const [s1] = created.created
  assert.match(s1.code, /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/)
  console.log('ok - 학생 2명 일괄 생성, 반 배정')

  const sc = client()
  await sc.auth.signInWithPassword({ email: codeToEmail(s1.code), password: s1.code })
  const { data: myClasses } = await sc.from('class_students').select('class_id')
  assert.equal(myClasses.length, 1)
  console.log('ok - 학생이 코드로 로그인하고 자기 반이 보인다')

  const { data: codes } = await A.c.from('student_codes').select('code')
  assert.equal(codes.length, 2)
  console.log('ok - 원장은 학생 코드 목록을 본다')

  const { error: forbidden } = await call(B.c, { action: 'create', academy_id: A.aid, names: ['침입'] })
  assert.equal(forbidden?.context?.status, 403)
  const { error: forbidden2 } = await call(B.c, { action: 'reissue', academy_id: A.aid, student_id: s1.student_id })
  assert.equal(forbidden2?.context?.status, 403)
  console.log('ok - ⑤ 다른 학원 원장이 호출하면 403')

  const { data: re } = await call(A.c, { action: 'reissue', academy_id: A.aid, student_id: s1.student_id })
  assert.equal(await canLogin(s1.code), false, '이전 코드는 무효')
  assert.equal(await canLogin(re.code), true, '새 코드는 로그인됨')
  console.log('ok - 재발급 후 이전 코드 실패, 새 코드 성공')

  await call(A.c, { action: 'retire', academy_id: A.aid, student_id: s1.student_id })
  assert.equal(await canLogin(re.code), false, '퇴원 학생은 로그인 불가')
  const { data: roster } = await A.c.from('academy_members').select('left_at').eq('user_id', s1.student_id).single()
  assert.ok(roster.left_at)
  console.log('ok - 퇴원 학생 로그인 실패, left_at 기록')

  const { data: back } = await call(A.c, { action: 'restore', academy_id: A.aid, student_id: s1.student_id })
  assert.equal(await canLogin(back.code), true)
  console.log('ok - 복귀 시 새 코드로 로그인')
} finally {
  // 테스트 데이터 정리: 학원(멤버·반 등 cascade) → auth 사용자
  if (academyIds.length || userIds.length) {
    const list = (ids) => ids.map((id) => `'${id}'`).join(',') || 'null'
    const sql = `delete from public.academies where id in (${list(academyIds)}); delete from auth.users where id in (${list(userIds)});`
    execSync(`npx supabase db query --linked "${sql}"`, { stdio: 'ignore' })
    console.log('# 테스트 데이터 정리 완료')
  }
}
