-- 학생 정보(나이·학교·과목). 원장이 '학생 관리'에서 학생을 추가할 때 함께 저장한다.
-- 원장·선생님은 읽고 고칠 수 있고, 학생은 자기 정보만 본다
create table public.student_profiles (
  academy_id uuid not null,
  student_id uuid not null,
  age smallint check (age between 3 and 100),
  school text check (length(school) <= 50),
  subjects text[] not null default '{}' check (cardinality(subjects) <= 20),
  primary key (academy_id, student_id),
  foreign key (academy_id, student_id) references public.academy_members (academy_id, user_id) on delete cascade
);
alter table public.student_profiles enable row level security;

create policy "조회" on public.student_profiles for select using (
  public.is_staff(academy_id) or (student_id = (select auth.uid()) and public.is_member(academy_id))
);
-- 프로필이 없던 학생도 고칠 수 있게 insert·update 모두 staff에게 (upsert)
create policy "staff 추가" on public.student_profiles for insert with check (
  public.is_staff(academy_id) and exists (
    select 1 from public.academy_members m
    where m.academy_id = student_profiles.academy_id and m.user_id = student_profiles.student_id and m.role = 'student'
  )
);
create policy "staff 수정" on public.student_profiles for update using (public.is_staff(academy_id)) with check (public.is_staff(academy_id));
