-- ClassLog P0 스키마. 설계 근거는 PLAN.md 1·2절.
-- 모든 행에 academy_id를 두고, 복합 FK로 "다른 학원의 반/학생/숙제"를 가리키지 못하게 한다.

-- ============ enum ============
create type public.member_role as enum ('owner', 'teacher', 'student', 'parent');
create type public.homework_status as enum ('done', 'partial', 'none');
create type public.grade_level as enum ('high', 'mid', 'low');
create type public.event_kind as enum ('exam', 'cancel', 'makeup', 'etc');

-- 8자리 코드. 헷갈리는 문자(0 O 1 I L) 제외
create function public.gen_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', (get_byte(b, i) % 31) + 1, 1), '')
  from extensions.gen_random_bytes(8) b, generate_series(0, 7) i
$$;

-- ============ 테이블 ============
create table public.academies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 50),
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.academy_members (
  academy_id uuid not null references public.academies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null,
  name text not null check (length(trim(name)) between 1 and 30),
  left_at timestamptz,  -- 학생 퇴원 시각. null이면 재원
  created_at timestamptz not null default now(),
  primary key (academy_id, user_id)
);
create index on public.academy_members (user_id);

-- 선생님 초대 코드. 학생이 읽으면 선생님으로 가입할 수 있으므로 원장만 읽는 별도 테이블
create table public.teacher_codes (
  academy_id uuid primary key references public.academies (id) on delete cascade,
  code text not null unique default public.gen_code()
);

-- 학생 로그인 코드. Edge Function(service_role)만 쓰고, staff만 읽는다
create table public.student_codes (
  academy_id uuid not null,
  student_id uuid not null,
  code text not null unique,
  primary key (academy_id, student_id),
  foreign key (academy_id, student_id) references public.academy_members (academy_id, user_id) on delete cascade
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 50),
  teacher_id uuid,
  created_at timestamptz not null default now(),
  unique (id, academy_id),
  foreign key (academy_id, teacher_id) references public.academy_members (academy_id, user_id) on delete set null (teacher_id)
);

create table public.class_schedules (
  class_id uuid not null,
  academy_id uuid not null,
  weekday smallint not null check (weekday between 0 and 6),  -- 0=일요일 (JS Date.getDay와 같음)
  start_time time not null,
  end_time time not null check (end_time > start_time),
  primary key (class_id, weekday),
  foreign key (class_id, academy_id) references public.classes (id, academy_id) on delete cascade
);

create table public.class_students (
  class_id uuid not null,
  student_id uuid not null,
  academy_id uuid not null,
  primary key (class_id, student_id),
  foreign key (class_id, academy_id) references public.classes (id, academy_id) on delete cascade,
  foreign key (academy_id, student_id) references public.academy_members (academy_id, user_id) on delete cascade
);
create index on public.class_students (student_id);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null,
  class_id uuid not null,
  title text not null check (length(trim(title)) between 1 and 100),
  memo text,
  due_date date not null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (id, academy_id),
  foreign key (class_id, academy_id) references public.classes (id, academy_id) on delete cascade
);
create index on public.assignments (class_id, due_date);

create table public.homework_checks (
  assignment_id uuid not null,
  student_id uuid not null,
  academy_id uuid not null,
  status public.homework_status not null,
  updated_at timestamptz not null default now(),
  primary key (assignment_id, student_id),
  foreign key (assignment_id, academy_id) references public.assignments (id, academy_id) on delete cascade,
  foreign key (academy_id, student_id) references public.academy_members (academy_id, user_id) on delete cascade
);
create index on public.homework_checks (student_id);

-- 수업 = (class_id, date). 행이 있으면 결석
create table public.absences (
  class_id uuid not null,
  date date not null,
  student_id uuid not null,
  academy_id uuid not null,
  primary key (class_id, date, student_id),
  foreign key (class_id, academy_id) references public.classes (id, academy_id) on delete cascade,
  foreign key (academy_id, student_id) references public.academy_members (academy_id, user_id) on delete cascade
);
create index on public.absences (student_id);

-- 그날 수업 성취도. 학생은 select 정책이 없어 아예 못 읽는다
create table public.grades (
  class_id uuid not null,
  date date not null,
  student_id uuid not null,
  academy_id uuid not null,
  grade public.grade_level not null,
  primary key (class_id, date, student_id),
  foreign key (class_id, academy_id) references public.classes (id, academy_id) on delete cascade,
  foreign key (academy_id, student_id) references public.academy_members (academy_id, user_id) on delete cascade
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  class_id uuid,  -- null = 학원 전체
  title text not null check (length(trim(title)) between 1 and 100),
  kind public.event_kind not null default 'etc',
  date date not null,
  time time,
  memo text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (class_id, academy_id) references public.classes (id, academy_id) on delete cascade
);
create index on public.events (academy_id, date);

create table public.notices (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies (id) on delete cascade,
  class_id uuid,  -- null = 학원 전체
  title text not null check (length(trim(title)) between 1 and 100),
  body text not null default '',
  author_id uuid default auth.uid() references auth.users (id) on delete set null,  -- 선생님을 내보내도 공지는 남음
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (class_id, academy_id) references public.classes (id, academy_id) on delete cascade
);
create index on public.notices (academy_id, created_at desc);

-- ============ RLS 헬퍼 ============
-- security definer: academy_members 정책이 자기 자신을 다시 조회하며 무한 반복되는 것을 막는다
create function public.is_member(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.academy_members
    where academy_id = aid and user_id = (select auth.uid()) and left_at is null
  )
$$;

create function public.is_staff(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.academy_members
    where academy_id = aid and user_id = (select auth.uid()) and role in ('owner', 'teacher')
  )
$$;

create function public.is_owner(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.academy_members
    where academy_id = aid and user_id = (select auth.uid()) and role = 'owner'
  )
$$;

create function public.in_class(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.class_students cs
    join public.academy_members m on m.academy_id = cs.academy_id and m.user_id = cs.student_id
    where cs.class_id = cid and cs.student_id = (select auth.uid()) and m.left_at is null
  )
$$;

-- ============ RLS 정책 ============
alter table public.academies enable row level security;
alter table public.academy_members enable row level security;
alter table public.teacher_codes enable row level security;
alter table public.student_codes enable row level security;
alter table public.classes enable row level security;
alter table public.class_schedules enable row level security;
alter table public.class_students enable row level security;
alter table public.assignments enable row level security;
alter table public.homework_checks enable row level security;
alter table public.absences enable row level security;
alter table public.grades enable row level security;
alter table public.events enable row level security;
alter table public.notices enable row level security;

-- academies: 생성은 RPC create_academy로만
create policy "멤버 조회" on public.academies for select using (public.is_member(id));
create policy "원장 수정" on public.academies for update using (public.is_owner(id)) with check (public.is_owner(id));

-- academy_members: 추가는 RPC/Edge Function으로만. 학생은 자기 자신과 원장·선생님만 본다
create policy "멤버 조회" on public.academy_members for select using (
  public.is_staff(academy_id)
  or user_id = (select auth.uid())
  or (public.is_member(academy_id) and role in ('owner', 'teacher'))
);
create policy "이름 수정" on public.academy_members for update using (
  user_id = (select auth.uid())
  or public.is_owner(academy_id)
  or (public.is_staff(academy_id) and role = 'student')
);
create policy "원장이 선생님 내보내기" on public.academy_members for delete using (
  public.is_owner(academy_id) and role = 'teacher'
);
-- 역할·퇴원 여부는 클라이언트가 바꿀 수 없게 이름 열만 수정 허용
revoke update on public.academy_members from anon, authenticated;
grant update (name) on public.academy_members to authenticated;

create policy "원장 조회" on public.teacher_codes for select using (public.is_owner(academy_id));
create policy "staff 조회" on public.student_codes for select using (public.is_staff(academy_id));

create policy "조회" on public.classes for select using (public.is_staff(academy_id) or public.in_class(id));
create policy "staff 쓰기" on public.classes for all using (public.is_staff(academy_id)) with check (public.is_staff(academy_id));

create policy "조회" on public.class_schedules for select using (public.is_staff(academy_id) or public.in_class(class_id));
create policy "staff 쓰기" on public.class_schedules for all using (public.is_staff(academy_id)) with check (public.is_staff(academy_id));

create policy "조회" on public.class_students for select using (
  public.is_staff(academy_id) or (student_id = (select auth.uid()) and public.is_member(academy_id))
);
create policy "staff 쓰기" on public.class_students for all using (public.is_staff(academy_id)) with check (
  public.is_staff(academy_id) and exists (
    select 1 from public.academy_members m
    where m.academy_id = class_students.academy_id and m.user_id = class_students.student_id and m.role = 'student'
  )
);

create policy "조회" on public.assignments for select using (public.is_staff(academy_id) or public.in_class(class_id));
create policy "staff 쓰기" on public.assignments for all using (public.is_staff(academy_id)) with check (public.is_staff(academy_id));

create policy "조회" on public.homework_checks for select using (
  public.is_staff(academy_id) or (student_id = (select auth.uid()) and public.is_member(academy_id))
);
create policy "staff 쓰기" on public.homework_checks for all using (public.is_staff(academy_id)) with check (public.is_staff(academy_id));

create policy "조회" on public.absences for select using (
  public.is_staff(academy_id) or (student_id = (select auth.uid()) and public.is_member(academy_id))
);
create policy "staff 쓰기" on public.absences for all using (public.is_staff(academy_id)) with check (public.is_staff(academy_id));

create policy "staff 전용" on public.grades for all using (public.is_staff(academy_id)) with check (public.is_staff(academy_id));

create policy "조회" on public.events for select using (
  public.is_staff(academy_id) or (public.is_member(academy_id) and (class_id is null or public.in_class(class_id)))
);
create policy "staff 쓰기" on public.events for all using (public.is_staff(academy_id)) with check (public.is_staff(academy_id));

create policy "조회" on public.notices for select using (
  public.is_staff(academy_id) or (public.is_member(academy_id) and (class_id is null or public.in_class(class_id)))
);
create policy "staff 쓰기" on public.notices for all using (public.is_staff(academy_id)) with check (public.is_staff(academy_id));

-- ============ RPC ============
-- P0: 계정 하나 = 학원 하나
create function public.create_academy(p_academy_name text, p_owner_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  aid uuid;
begin
  if uid is null then raise exception '로그인이 필요합니다'; end if;
  if exists (select 1 from public.academy_members where user_id = uid) then
    raise exception '이미 소속된 학원이 있습니다';
  end if;
  insert into public.academies (name, created_by) values (trim(p_academy_name), uid) returning id into aid;
  insert into public.academy_members (academy_id, user_id, role, name) values (aid, uid, 'owner', trim(p_owner_name));
  insert into public.teacher_codes (academy_id) values (aid);
  return aid;
end $$;

create function public.join_academy(p_code text, p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  aid uuid;
begin
  if uid is null then raise exception '로그인이 필요합니다'; end if;
  if exists (select 1 from public.academy_members where user_id = uid) then
    raise exception '이미 소속된 학원이 있습니다';
  end if;
  select academy_id into aid from public.teacher_codes where code = upper(trim(p_code));
  if aid is null then raise exception '초대 코드가 올바르지 않습니다'; end if;
  insert into public.academy_members (academy_id, user_id, role, name) values (aid, uid, 'teacher', trim(p_name));
  return aid;
end $$;

create function public.regenerate_teacher_code(p_academy_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  new_code text;
begin
  if not public.is_owner(p_academy_id) then raise exception '원장만 할 수 있습니다'; end if;
  update public.teacher_codes set code = public.gen_code() where academy_id = p_academy_id returning code into new_code;
  return new_code;
end $$;

revoke execute on function public.create_academy, public.join_academy, public.regenerate_teacher_code from public, anon;
grant execute on function public.create_academy, public.join_academy, public.regenerate_teacher_code to authenticated;
