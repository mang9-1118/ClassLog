import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'

export interface Schedule {
  weekday: number // 0=일
  start: string // 'HH:MM'
  end: string
}

export interface ClassSummary {
  id: string
  name: string
  teacherId: string | null
  teacherName: string | null
  schedules: Schedule[]
  studentCount: number
}

export interface Student {
  id: string
  name: string
  code: string | null
  leftAt: string | null
}

const academyId = () => useSession.getState().member!.academyId
const keys = {
  classes: ['classes'] as const,
  classDetail: (id: string) => ['class', id] as const,
  teachers: ['teachers'] as const,
}

const toSchedule = (s: { weekday: number; start_time: string; end_time: string }): Schedule => ({
  weekday: s.weekday,
  start: s.start_time.slice(0, 5),
  end: s.end_time.slice(0, 5),
})
const byWeekday = (a: Schedule, b: Schedule) => a.weekday - b.weekday

type Result<T> = { data: T; error: { message: string } | null }
// 결과가 꼭 있어야 하는 조회
function check<T>({ data, error }: Result<T>): NonNullable<T> {
  if (error) throw new Error(error.message)
  if (data == null) throw new Error('데이터를 찾을 수 없어요')
  return data
}
// 쓰기·삭제처럼 결과 데이터가 없는 요청
function ok({ error }: Result<unknown>) {
  if (error) throw new Error(error.message)
}

// ============ 반 ============
export function useClasses() {
  return useQuery({
    queryKey: keys.classes,
    queryFn: async (): Promise<ClassSummary[]> => {
      const rows = check(
        await supabase
          .from('classes')
          .select('id, name, teacher_id, academy_members(name), class_schedules(weekday, start_time, end_time), class_students(academy_members(left_at))')
          .order('created_at'),
      )
      return rows.map((c) => ({
        id: c.id,
        name: c.name,
        teacherId: c.teacher_id,
        teacherName: c.academy_members?.name ?? null,
        schedules: c.class_schedules.map(toSchedule).sort(byWeekday),
        studentCount: c.class_students.filter((s) => s.academy_members && !s.academy_members.left_at).length,
      }))
    },
  })
}

export function useClass(id: string) {
  return useQuery({
    queryKey: keys.classDetail(id),
    queryFn: async () => {
      const c = check(
        await supabase
          .from('classes')
          .select('id, name, teacher_id, academy_members(name), class_schedules(weekday, start_time, end_time), class_students(student_id, academy_members(name, left_at))')
          .eq('id', id)
          .single(),
      )
      const ids = c.class_students.map((s) => s.student_id)
      const codes = ids.length ? check(await supabase.from('student_codes').select('student_id, code').in('student_id', ids)) : []
      const codeOf = new Map(codes.map((r) => [r.student_id, r.code]))
      const students: Student[] = c.class_students
        .map((s) => ({ id: s.student_id, name: s.academy_members?.name ?? '', code: codeOf.get(s.student_id) ?? null, leftAt: s.academy_members?.left_at ?? null }))
        .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
      return {
        id: c.id,
        name: c.name,
        teacherId: c.teacher_id,
        teacherName: c.academy_members?.name ?? null,
        schedules: c.class_schedules.map(toSchedule).sort(byWeekday),
        students,
      }
    },
  })
}

function useInvalidate() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries()
}

export function useCreateClass() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (name: string) =>
      check(await supabase.from('classes').insert({ academy_id: academyId(), name: name.trim() }).select('id').single()).id,
    onSuccess: invalidate,
  })
}

export function useUpdateClass(id: string) {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (patch: { name?: string; teacher_id?: string | null }) =>
      ok(await supabase.from('classes').update(patch).eq('id', id)),
    onSuccess: invalidate,
  })
}

export function useDeleteClass(id: string) {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async () => ok(await supabase.from('classes').delete().eq('id', id)),
    onSuccess: invalidate,
  })
}

// 시간표는 통째로 바꾼다: 기존 요일을 지우고 새로 넣는다
export function useSaveSchedule(classId: string) {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (schedules: Schedule[]) => {
      ok(await supabase.from('class_schedules').delete().eq('class_id', classId))
      if (schedules.length === 0) return
      ok(
        await supabase.from('class_schedules').insert(
          schedules.map((s) => ({ class_id: classId, academy_id: academyId(), weekday: s.weekday, start_time: s.start, end_time: s.end })),
        ),
      )
    },
    onSuccess: invalidate,
  })
}

// ============ 학생 ============
export function useEnroll(classId: string) {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (studentIds: string[]) =>
      ok(await supabase.from('class_students').insert(studentIds.map((id) => ({ class_id: classId, student_id: id, academy_id: academyId() })))),
    onSuccess: invalidate,
  })
}

export function useUnenroll(classId: string) {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (studentId: string) => ok(await supabase.from('class_students').delete().eq('class_id', classId).eq('student_id', studentId)),
    onSuccess: invalidate,
  })
}

export function useRenameMember() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ userId, name }: { userId: string; name: string }) =>
      ok(await supabase.from('academy_members').update({ name: name.trim() }).eq('academy_id', academyId()).eq('user_id', userId)),
    onSuccess: invalidate,
  })
}

// Edge Function student-accounts: 계정 생성·코드 재발급·퇴원·복귀 (service_role이 필요해서 서버에서)
async function studentAccounts<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('student-accounts', { body: { academy_id: academyId(), ...body } })
  if (error) {
    const detail = await (error as { context?: Response }).context?.json?.().catch(() => null)
    throw new Error(detail?.error ?? error.message)
  }
  return data as T
}

export function useStudentAction(action: 'reissue' | 'retire' | 'restore') {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (studentId: string) => studentAccounts<{ code?: string }>({ action, student_id: studentId }),
    onSuccess: invalidate,
  })
}

// ============ 선생님 ============
export function useTeachers() {
  return useQuery({
    queryKey: keys.teachers,
    queryFn: async () =>
      check(
        await supabase.from('academy_members').select('user_id, name, role').eq('academy_id', academyId()).in('role', ['owner', 'teacher']).order('name'),
      ).map((m) => ({ id: m.user_id, name: m.name, role: m.role })),
  })
}

// ============ 학생 상세·이력 ============
export function useStudent(id: string) {
  return useQuery({
    queryKey: ['student', id],
    queryFn: async () => {
      const m = check(
        await supabase
          .from('academy_members')
          .select('user_id, name, left_at, student_profiles(age, school, subjects), class_students(classes(id, name))')
          .eq('academy_id', academyId())
          .eq('user_id', id)
          .single(),
      )
      const { data: code } = await supabase.from('student_codes').select('code').eq('student_id', id).maybeSingle()
      return {
        id: m.user_id,
        name: m.name,
        leftAt: m.left_at,
        code: code?.code ?? null,
        age: m.student_profiles?.age ?? null,
        school: m.student_profiles?.school ?? null,
        subjects: m.student_profiles?.subjects ?? [],
        classes: m.class_students.flatMap((cs) => (cs.classes ? [cs.classes] : [])),
      }
    },
  })
}

export interface HistoryDay {
  date: string
  className: string
  absent: boolean
  grade: 'high' | 'mid' | 'low' | null
  homework: { title: string; status: 'done' | 'partial' | 'none' }[]
}

// 날짜·반별로 숙제 상태, 결석, 성취도를 모은다 (최신순)
export function useStudentHistory(id: string) {
  return useQuery({
    queryKey: ['student-history', id],
    queryFn: async (): Promise<HistoryDay[]> => {
      const [checks, absences, grades] = await Promise.all([
        supabase.from('homework_checks').select('status, assignments(title, due_date, class_id, classes(name))').eq('student_id', id),
        supabase.from('absences').select('date, class_id, classes(name)').eq('student_id', id),
        supabase.from('grades').select('date, class_id, grade, classes(name)').eq('student_id', id),
      ])
      const days = new Map<string, HistoryDay>()
      const day = (date: string, classId: string, className: string) => {
        const key = `${date}|${classId}`
        if (!days.has(key)) days.set(key, { date, className, absent: false, grade: null, homework: [] })
        return days.get(key)!
      }
      for (const c of check(checks)) {
        if (c.assignments) day(c.assignments.due_date, c.assignments.class_id, c.assignments.classes?.name ?? '').homework.push({ title: c.assignments.title, status: c.status })
      }
      for (const a of check(absences)) day(a.date, a.class_id, a.classes?.name ?? '').absent = true
      for (const g of check(grades)) day(g.date, g.class_id, g.classes?.name ?? '').grade = g.grade
      return [...days.values()].sort((a, b) => b.date.localeCompare(a.date) || a.className.localeCompare(b.className, 'ko'))
    },
  })
}

// ============ 숙제 (반 상세) ============
export function useAssignments(classId: string) {
  return useQuery({
    queryKey: ['assignments', classId],
    queryFn: async () =>
      check(await supabase.from('assignments').select('id, title, memo, due_date').eq('class_id', classId).order('due_date', { ascending: false }).limit(30)),
  })
}

// 제목·마감일 수정. 검사가 미뤄지면 마감일을 실제 검사할 수업 날짜로 바꾼다
export function useUpdateAssignment() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string; title?: string; due_date?: string }) => ok(await supabase.from('assignments').update(patch).eq('id', id)),
    onSuccess: invalidate,
  })
}
