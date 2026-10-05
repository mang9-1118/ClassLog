// Edge Function student-accounts 통합 테스트. 실제 프로젝트에 계정을 만들고 끝나면 지운다.
// 실행: node --env-file=.env.local supabase/tests/student-accounts.test.mjs
import { createClient } from '@supabase/supabase-js'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'

const url = process.env.EXPO_PUBLIC_SUPABASE_URL
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
const client = () => createClient(url, key, { auth: { persistSession: false } })
const codeToEmail = (code) => `${code.toLowerCase()}@student.classlog.invalid` // lib/studentCode.ts와 같음
const tag = Date.now()
const academyIds = []
const userIds = []

async function owner(label) {
  const c = client()
  const { data, error } = await c.auth.signUp({ email: `owner-${label}-${tag}@test.classlog.invalid`, password: 'test-password-1' })
  assert.ifError(error)
  assert.ok(data.session, '이메일 인증이 꺼져 있어야 가입 즉시 세션이 생긴다')
  userIds.push(data.user.id)
  const { data: aid, error: e2 } = await c.rpc('create_academy', {
    p_academy_name: `테스트${label}`, p_owner_name: `원장${label}`, p_contact: '010-0000-0000', p_address: '테스트 주소',
  })
  assert.ifError(e2)
  academyIds.push(aid)
  return { c, aid }
}

// 개발자 승인은 테스트용 개발자 계정 없이 SQL로 처리
const approve = (aid) =>
  execSync(`npx supabase db query --linked "update public.academies set status = 'approved' where id = '${aid}'"`, { stdio: 'ignore' })

const call = (c, body) => c.functions.invoke('student-accounts', { body })
const canLogin = async (code) => !(await client().auth.signInWithPassword({ email: codeToEmail(code), password: code })).error

try {
  const A = await owner('A')
  const B = await owner('B')

  const { error: pending } = await call(A.c, { action: 'create', academy_id: A.aid, students: [{ name: '승인전' }] })
  assert.equal(pending?.context?.status, 403)
  console.log('ok - 승인 전 학원은 학생을 만들 수 없다(403)')
  approve(A.aid)
  approve(B.aid)

  const { data: created, error } = await call(A.c, {
    action: 'create',
    academy_id: A.aid,
    students: [{ name: '김학생', age: 15, school: '테스트중', subjects: [' 수학', '영어 ', ''] }, { name: ' 이학생 ' }, { name: '' }],
  })
  assert.ifError(error)
  assert.equal(created.created.length, 2, '이름이 빈 학생은 빼고 2명 생성')
  userIds.push(...created.created.map((s) => s.student_id))
  const [s1] = created.created
  assert.match(s1.code, /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/)
  const { data: profiles } = await A.c.from('student_profiles').select('student_id, age, school, subjects')
  const p1 = profiles.find((p) => p.student_id === s1.student_id)
  assert.deepEqual([p1.age, p1.school, p1.subjects], [15, '테스트중', ['수학', '영어']])
  assert.equal(profiles.length, 2, '정보를 안 적은 학생도 빈 프로필이 생긴다')
  console.log('ok - 원장이 학생 2명 생성, 나이·학교·과목 저장(공백·빈 과목 정리)')

  const sc = client()
  await sc.auth.signInWithPassword({ email: codeToEmail(s1.code), password: s1.code })
  const { data: myProfile } = await sc.from('student_profiles').select('student_id')
  assert.equal(myProfile.length, 1)
  console.log('ok - 학생이 코드로 로그인하고 자기 정보만 보인다')

  // 선생님: 학생 생성은 403, 코드 재발급은 가능
  const { data: tc } = await A.c.from('teacher_codes').select('code').single()
  const tch = client()
  const { data: tu } = await tch.auth.signUp({ email: `teacher-${tag}@test.classlog.invalid`, password: 'test-password-1' })
  userIds.push(tu.user.id)
  await tch.rpc('join_academy', { p_code: tc.code, p_name: '선생' })
  const { error: teacherCreate } = await call(tch, { action: 'create', academy_id: A.aid, students: [{ name: '선생이만든학생' }] })
  assert.equal(teacherCreate?.context?.status, 403)
  const { data: byTeacher, error: teacherReissue } = await call(tch, { action: 'reissue', academy_id: A.aid, student_id: created.created[1].student_id })
  assert.ifError(teacherReissue)
  assert.match(byTeacher.code, /^[A-Z2-9]{8}$/)
  console.log('ok - 선생님은 학생을 만들 수 없고(403), 코드 재발급은 할 수 있다')

  const { data: codes } = await A.c.from('student_codes').select('code')
  assert.equal(codes.length, 2)
  console.log('ok - 원장은 학생 코드 목록을 본다')

  const { error: forbidden } = await call(B.c, { action: 'create', academy_id: A.aid, students: [{ name: '침입' }] })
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
