-- 학원 간 데이터 분리와 학생 권한 테스트. 전부 rollback되므로 DB에 데이터가 남지 않는다.
-- 실행: npx supabase db query --linked -f supabase/tests/rls.test.sql  (supabase test db는 Docker가 필요해서 이 방식으로 돌린다)
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(18);

-- 사용자: A원장, A학생1, A학생2, B원장
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a0', 'owner-a@test.local'),
  ('00000000-0000-0000-0000-0000000000a1', 'student-a1@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'student-a2@test.local'),
  ('00000000-0000-0000-0000-0000000000b0', 'owner-b@test.local');

create temp table ids (k text primary key, v uuid);
grant select, insert on ids to authenticated;
-- db query는 마지막 결과만 돌려주므로 테스트 결과를 모아 두었다가 끝에 한 번에 조회
create temp table tap (n serial, line text);
grant insert, select on tap to authenticated;
grant usage on sequence tap_n_seq to authenticated;

create function pg_temp.login(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

-- 원장 둘이 RPC로 각자 학원 생성
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-0000000000a0');
insert into ids values ('A', create_academy('A학원', 'A원장'));
select pg_temp.login('00000000-0000-0000-0000-0000000000b0');
insert into ids values ('B', create_academy('B학원', 'B원장'));
reset role;

-- 학생 추가는 Edge Function(service_role)이 하는 일이므로 postgres로 직접 넣는다
insert into academy_members (academy_id, user_id, role, name) values
  ((select v from ids where k = 'A'), '00000000-0000-0000-0000-0000000000a1', 'student', '학생1'),
  ((select v from ids where k = 'A'), '00000000-0000-0000-0000-0000000000a2', 'student', '학생2');
insert into student_codes values
  ((select v from ids where k = 'A'), '00000000-0000-0000-0000-0000000000a1', 'TESTCODE');

-- A원장: 반·숙제·검사·성취도 생성
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-0000000000a0');
insert into classes (academy_id, name) values ((select v from ids where k = 'A'), 'A수학') ;
reset role;
insert into ids values ('classA', (select id from classes where name = 'A수학'));
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-0000000000a0');
insert into class_students (class_id, student_id, academy_id) values
  ((select v from ids where k = 'classA'), '00000000-0000-0000-0000-0000000000a1', (select v from ids where k = 'A')),
  ((select v from ids where k = 'classA'), '00000000-0000-0000-0000-0000000000a2', (select v from ids where k = 'A'));
insert into assignments (academy_id, class_id, title, due_date)
  values ((select v from ids where k = 'A'), (select v from ids where k = 'classA'), '교재 p.30', current_date);
insert into homework_checks (assignment_id, student_id, academy_id, status)
  select id, s, academy_id, 'done' from assignments, unnest(array[
    '00000000-0000-0000-0000-0000000000a1'::uuid, '00000000-0000-0000-0000-0000000000a2'::uuid]) s;
insert into grades (class_id, date, student_id, academy_id, grade) values
  ((select v from ids where k = 'classA'), current_date, '00000000-0000-0000-0000-0000000000a1', (select v from ids where k = 'A'), 'high');

-- ① 학원 간 분리
select pg_temp.login('00000000-0000-0000-0000-0000000000b0');
insert into tap (line) select is((select count(*) from academies), 1::bigint, '① B원장은 자기 학원만 본다');
insert into tap (line) select is((select count(*) from classes), 0::bigint, '① B원장은 A학원 반을 못 본다');
insert into tap (line) select is((select count(*) from academy_members where academy_id = (select v from ids where k = 'A')), 0::bigint, '① B원장은 A학원 멤버를 못 본다');
insert into tap (line) select throws_ok(
  $$ insert into classes (academy_id, name) values ((select v from ids where k = 'A'), '침입') $$,
  '42501', null, '① B원장은 A학원에 반을 못 만든다');
insert into tap (line) select is((select count(*) from teacher_codes), 1::bigint, '① B원장은 자기 학원 선생님 코드만 본다');

-- ② 학생은 성취도·코드를 못 받는다
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
insert into tap (line) select is((select count(*) from grades), 0::bigint, '② 학생의 grades 조회는 0행');
insert into tap (line) select is((select count(*) from student_codes), 0::bigint, '② 학생의 student_codes 조회는 0행');
insert into tap (line) select is((select count(*) from teacher_codes), 0::bigint, '② 학생은 선생님 초대 코드를 못 본다');
insert into tap (line) select is((select count(*) from homework_checks), 1::bigint, '② 학생은 자기 숙제 상태만 본다');
insert into tap (line) select is((select count(*) from academy_members where role = 'student'), 1::bigint, '② 학생은 다른 학생 명단을 못 본다');
insert into tap (line) select is((select count(*) from assignments), 1::bigint, '② 학생은 자기 반 숙제를 본다');

-- ③ 학생은 역할을 바꾸거나 기록을 쓸 수 없다
insert into tap (line) select throws_ok(
  $$ update academy_members set role = 'owner' where user_id = auth.uid() $$,
  '42501', null, '③ 학생은 자기 역할을 바꿀 수 없다');
insert into tap (line) select throws_ok(
  $$ select join_academy((select code from teacher_codes limit 1), '몰래') $$,
  'P0001', null, '③ 이미 소속된 학생은 선생님 코드로 합류할 수 없다');
insert into tap (line) select throws_ok(
  $$ insert into homework_checks (assignment_id, student_id, academy_id, status)
     select id, auth.uid(), academy_id, 'done' from assignments $$,
  '42501', null, '③ 학생은 숙제 상태를 직접 쓸 수 없다');
insert into tap (line) select lives_ok(
  $$ update academy_members set name = '새이름' where user_id = auth.uid() $$,
  '③ 학생은 자기 이름은 바꿀 수 있다');

-- ④ 복합 FK: 자기 학원 academy_id로 다른 학원 반을 가리키면 거부
select pg_temp.login('00000000-0000-0000-0000-0000000000b0');
insert into tap (line) select throws_ok(
  $$ insert into assignments (academy_id, class_id, title, due_date)
     values ((select academy_id from academy_members where user_id = auth.uid()),
             (select v from ids where k = 'classA'), '끼워넣기', current_date) $$,
  '23503', null, '④ 다른 학원 class_id를 넣으면 FK 에러');

-- ⑥ 퇴원 학생은 학원 데이터를 못 본다
reset role;
update academy_members set left_at = now() where user_id = '00000000-0000-0000-0000-0000000000a1';
set local role authenticated;
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
insert into tap (line) select is((select count(*) from assignments), 0::bigint, '⑥ 퇴원 학생은 숙제를 못 본다');
insert into tap (line) select is((select count(*) from homework_checks), 0::bigint, '⑥ 퇴원 학생은 숙제 상태를 못 본다');

reset role;
select line from (
  select n, line from tap
  union all select 1000, f from finish() f
) r order by n;
rollback;
