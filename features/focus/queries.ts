import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'

export type HomeworkStatus = 'done' | 'partial' | 'none'
export type Grade = 'high' | 'mid' | 'low'

export interface Lesson {
  className: string
  schedules: { weekday: number; start: string }[]
  students: { id: string; name: string }[]
  assignments: { id: string; title: string; memo: string | null }[]
  checks: Record<string, HomeworkStatus> // `${assignmentId}:${studentId}`
  absent: Record<string, true> // studentId
  grades: Record<string, Grade> // studentId
}

const academyId = () => useSession.getState().member!.academyId
const lessonKey = (classId: string, date: string) => ['lesson', classId, date] as const
export const checkKey = (assignmentId: string, studentId: string) => `${assignmentId}:${studentId}`

function check<T>({ data, error }: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (error) throw new Error(error.message)
  return data as NonNullable<T>
}
function ok({ error }: { error: { message: string } | null }) {
  if (error) throw new Error(error.message)
}

// 수업 하나 = (반, 날짜). 그날 마감 숙제·검사 상태·결석·성취도를 한 번에 불러온다
export function useLesson(classId: string, date: string) {
  return useQuery({
    queryKey: lessonKey(classId, date),
    queryFn: async (): Promise<Lesson> => {
      const [cls, assignments, absences, grades] = await Promise.all([
        supabase
          .from('classes')
          .select('name, class_schedules(weekday, start_time), class_students(student_id, academy_members(name, left_at))')
          .eq('id', classId)
          .single(),
        supabase.from('assignments').select('id, title, memo').eq('class_id', classId).eq('due_date', date).order('created_at'),
        supabase.from('absences').select('student_id').eq('class_id', classId).eq('date', date),
        supabase.from('grades').select('student_id, grade').eq('class_id', classId).eq('date', date),
      ])
      const c = check(cls)
      const a = check(assignments)
      const checks = a.length
        ? check(await supabase.from('homework_checks').select('assignment_id, student_id, status').in('assignment_id', a.map((x) => x.id)))
        : []
      return {
        className: c.name,
        schedules: c.class_schedules.map((s) => ({ weekday: s.weekday, start: s.start_time.slice(0, 5) })),
        students: c.class_students
          .filter((s) => s.academy_members && !s.academy_members.left_at)
          .map((s) => ({ id: s.student_id, name: s.academy_members!.name }))
          .sort((x, y) => x.name.localeCompare(y.name, 'ko')),
        assignments: a,
        checks: Object.fromEntries(checks.map((k) => [checkKey(k.assignment_id, k.student_id), k.status])),
        absent: Object.fromEntries(check(absences).map((r) => [r.student_id, true as const])),
        grades: Object.fromEntries(check(grades).map((r) => [r.student_id, r.grade])),
      }
    },
  })
}

// 1-Tap 기록용 낙관적 업데이트: 화면은 바로 바꾸고, 서버 저장은 뒤에서. 실패하면 되돌린다.
// 칸마다 이 훅을 따로 쓰고 scope로 줄 세워, 같은 칸을 연타해도 저장 순서가 꼬이지 않는다
function useLessonMutation<V>(
  classId: string,
  date: string,
  scope: string,
  apply: (lesson: Lesson, vars: V) => Lesson,
  save: (vars: V) => Promise<void>,
) {
  const qc = useQueryClient()
  const key = lessonKey(classId, date)
  const addError = useFocusErrors((s) => s.add)
  return useMutation({
    mutationKey: ['lesson'],
    scope: { id: `${classId}:${date}:${scope}` },
    mutationFn: save,
    onMutate: async (vars: V) => {
      await qc.cancelQueries({ queryKey: key })
      const before = qc.getQueryData<Lesson>(key)
      if (before) qc.setQueryData(key, apply(before, vars))
      return { before }
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.before) qc.setQueryData(key, ctx.before)
      addError()
    },
    onSettled: () => {
      // 다른 기록이 아직 남아 있으면 덮어쓰지 않게, 마지막 하나가 끝났을 때만 서버 값으로 맞춘다
      if (qc.isMutating({ mutationKey: ['lesson'] }) <= 1) void qc.invalidateQueries({ queryKey: key })
    },
  })
}

export function useSetCheck(classId: string, date: string, assignmentId: string, studentId: string) {
  return useLessonMutation<HomeworkStatus | null>(
    classId,
    date,
    `check:${assignmentId}:${studentId}`,
    (l, status) => {
      const checks = { ...l.checks }
      const k = checkKey(assignmentId, studentId)
      if (status) checks[k] = status
      else delete checks[k]
      return { ...l, checks }
    },
    async (status) =>
      status
        ? ok(await supabase.from('homework_checks').upsert({ assignment_id: assignmentId, student_id: studentId, academy_id: academyId(), status, updated_at: new Date().toISOString() }))
        : ok(await supabase.from('homework_checks').delete().eq('assignment_id', assignmentId).eq('student_id', studentId)),
  )
}

export function useSetAbsent(classId: string, date: string, studentId: string) {
  return useLessonMutation<boolean>(
    classId,
    date,
    `absent:${studentId}`,
    (l, isAbsent) => {
      const absent = { ...l.absent }
      if (isAbsent) absent[studentId] = true
      else delete absent[studentId]
      return { ...l, absent }
    },
    async (isAbsent) =>
      isAbsent
        ? ok(await supabase.from('absences').upsert({ class_id: classId, date, student_id: studentId, academy_id: academyId() }))
        : ok(await supabase.from('absences').delete().eq('class_id', classId).eq('date', date).eq('student_id', studentId)),
  )
}

export function useSetGrade(classId: string, date: string, studentId: string) {
  return useLessonMutation<Grade | null>(
    classId,
    date,
    `grade:${studentId}`,
    (l, grade) => {
      const grades = { ...l.grades }
      if (grade) grades[studentId] = grade
      else delete grades[studentId]
      return { ...l, grades }
    },
    async (grade) =>
      grade
        ? ok(await supabase.from('grades').upsert({ class_id: classId, date, student_id: studentId, academy_id: academyId(), grade }))
        : ok(await supabase.from('grades').delete().eq('class_id', classId).eq('date', date).eq('student_id', studentId)),
  )
}

// '나머지 완료': 아직 아무것도 안 누른 칸만 완료로 채운다
export function useCompleteRest(classId: string, date: string, assignmentId: string) {
  return useLessonMutation<string[]>(
    classId,
    date,
    `rest:${assignmentId}`,
    (l, studentIds) => ({ ...l, checks: { ...l.checks, ...Object.fromEntries(studentIds.map((s) => [checkKey(assignmentId, s), 'done' as const])) } }),
    async (studentIds) =>
      ok(
        await supabase.from('homework_checks').upsert(
          studentIds.map((s) => ({ assignment_id: assignmentId, student_id: s, academy_id: academyId(), status: 'done' as const })),
          { ignoreDuplicates: true }, // 그사이 누가 누른 칸은 건드리지 않는다
        ),
      ),
  )
}

export const usePendingRecords = () => useIsMutating({ mutationKey: ['lesson'] })

// 숙제 추가 (그날 검사할 숙제 / 다음 숙제)
export function useAddAssignment(classId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (a: { title: string; memo?: string; dueDate: string }) =>
      ok(await supabase.from('assignments').insert({ academy_id: academyId(), class_id: classId, title: a.title.trim(), memo: a.memo?.trim() || null, due_date: a.dueDate })),
    onSuccess: () => qc.invalidateQueries(),
  })
}

// 저장에 실패해 되돌린 기록 수 (집중 모드 위쪽 알림용)
export const useFocusErrors = create<{ count: number; add: () => void; clear: () => void }>((set) => ({
  count: 0,
  add: () => set((s) => ({ count: s.count + 1 })),
  clear: () => set({ count: 0 }),
}))
