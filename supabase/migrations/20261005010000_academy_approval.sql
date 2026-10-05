-- 학원 개설 승인. PLAN.md 2-1절.
-- 원장이 신청하면 pending, 개발자(platform_admins)가 승인하면 approved. 승인 전 학원은 모든 기능이 막힌다.

create type public.academy_status as enum ('pending', 'approved');
alter table public.academies add column status public.academy_status not null default 'pending';

-- 연락처·주소는 선생님·학생이 못 보게 학원 테이블과 분리
create table public.academy_requests (
  academy_id uuid primary key references public.academies (id) on delete cascade,
  contact text not null check (length(trim(contact)) between 1 and 30),
  address text not null check (length(trim(address)) between 1 and 200),
  created_at timestamptz not null default now()
);

-- 개발자 계정. 앱에서 추가하는 기능은 없고 SQL로만 넣는다
create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.academy_requests enable row level security;
alter table public.platform_admins enable row level security;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.platform_admins where user_id = (select auth.uid()))
$$;

-- ============ 헬퍼: 승인된 학원만 인정 ============
create or replace function public.is_member(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.academy_members m join public.academies a on a.id = m.academy_id
    where m.academy_id = aid and m.user_id = (select auth.uid()) and m.left_at is null and a.status = 'approved'
  )
$$;

create or replace function public.is_staff(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.academy_members m join public.academies a on a.id = m.academy_id
    where m.academy_id = aid and m.user_id = (select auth.uid()) and m.role in ('owner', 'teacher') and a.status = 'approved'
  )
$$;

create or replace function public.is_owner(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.academy_members m join public.academies a on a.id = m.academy_id
    where m.academy_id = aid and m.user_id = (select auth.uid()) and m.role = 'owner' and a.status = 'approved'
  )
$$;

create or replace function public.in_class(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.class_students cs
    join public.academy_members m on m.academy_id = cs.academy_id and m.user_id = cs.student_id
    join public.academies a on a.id = cs.academy_id
    where cs.class_id = cid and cs.student_id = (select auth.uid()) and m.left_at is null and a.status = 'approved'
  )
$$;

-- ============ 정책 ============
-- 신청한 원장은 승인 전에도 자기 학원(상태 확인용)을 본다. 개발자는 전부 본다
drop policy "멤버 조회" on public.academies;
create policy "조회" on public.academies for select using (
  public.is_member(id) or created_by = (select auth.uid()) or public.is_admin()
);
-- 원장이 status를 직접 바꾸지 못하게 이름만 수정 허용
revoke update on public.academies from anon, authenticated;
grant update (name) on public.academies to authenticated;

drop policy "멤버 조회" on public.academy_members;
create policy "멤버 조회" on public.academy_members for select using (
  public.is_staff(academy_id)
  or user_id = (select auth.uid())
  or (public.is_member(academy_id) and role in ('owner', 'teacher'))
  or public.is_admin()
);

create policy "원장·개발자 조회" on public.academy_requests for select using (
  public.is_admin()
  or exists (select 1 from public.academies a where a.id = academy_id and a.created_by = (select auth.uid()))
);

create policy "본인 확인" on public.platform_admins for select using (user_id = (select auth.uid()));

-- ============ RPC ============
drop function public.create_academy(text, text);
create function public.create_academy(p_academy_name text, p_owner_name text, p_contact text, p_address text) returns uuid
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
  insert into public.academy_requests (academy_id, contact, address) values (aid, trim(p_contact), trim(p_address));
  insert into public.teacher_codes (academy_id) values (aid);
  return aid;
end $$;

create or replace function public.join_academy(p_code text, p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  aid uuid;
begin
  if uid is null then raise exception '로그인이 필요합니다'; end if;
  if exists (select 1 from public.academy_members where user_id = uid) then
    raise exception '이미 소속된 학원이 있습니다';
  end if;
  select tc.academy_id into aid from public.teacher_codes tc
  join public.academies a on a.id = tc.academy_id
  where tc.code = upper(trim(p_code)) and a.status = 'approved';
  if aid is null then raise exception '초대 코드가 올바르지 않습니다'; end if;
  insert into public.academy_members (academy_id, user_id, role, name) values (aid, uid, 'teacher', trim(p_name));
  return aid;
end $$;

create function public.approve_academy(p_academy_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception '개발자만 할 수 있습니다'; end if;
  update public.academies set status = 'approved' where id = p_academy_id and status = 'pending';
end $$;

-- 반려 = 삭제. 원장은 소속이 사라져 다시 신청 화면으로 돌아간다
create function public.reject_academy(p_academy_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception '개발자만 할 수 있습니다'; end if;
  delete from public.academies where id = p_academy_id and status = 'pending';
end $$;

revoke execute on function public.create_academy(text, text, text, text), public.approve_academy, public.reject_academy from public, anon;
grant execute on function public.create_academy(text, text, text, text), public.approve_academy, public.reject_academy to authenticated;
