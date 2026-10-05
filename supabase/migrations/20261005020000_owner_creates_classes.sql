-- 반 만들기·삭제는 원장만. 이름·시간표·담당 수정은 선생님도 그대로 할 수 있다
drop policy "staff 쓰기" on public.classes;
create policy "원장 생성" on public.classes for insert with check (public.is_owner(academy_id));
create policy "staff 수정" on public.classes for update using (public.is_staff(academy_id)) with check (public.is_staff(academy_id));
create policy "원장 삭제" on public.classes for delete using (public.is_owner(academy_id));
