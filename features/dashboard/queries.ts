import { useQuery } from '@tanstack/react-query'
import { addDays, todayKST } from '@/lib/date'
import type { HomeworkResult, HomeworkStatus } from '@/lib/streak'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'

export interface StudentHomework extends HomeworkResult {
  id: string
  title: string
  memo: string | null
  className: string
}

export const GRASS_WEEKS = 12

// 학생 홈: 잔디(최근 12주)·Streak 계산용 과거 숙제 + 다가오는 숙제(30일).
// RLS로 자기 반 숙제·자기 검사 결과·자기 결석만 받고, 성취도는 아예 받지 않는다
export function useStudentHome() {
  const userId = useSession((s) => s.member?.userId)
  return useQuery({
    queryKey: ['student-home', userId],
    enabled: !!userId,
    queryFn: async (): Promise<StudentHomework[]> => {
      const today = todayKST()
      const from = addDays(today, -GRASS_WEEKS * 7 - 7)
      const to = addDays(today, 30)
      const [assignments, checks, absences] = await Promise.all([
        supabase.from('assignments').select('id, title, memo, due_date, class_id, classes(name)').gte('due_date', from).lte('due_date', to).order('due_date'),
        supabase.from('homework_checks').select('assignment_id, status').eq('student_id', userId!),
        supabase.from('absences').select('class_id, date').eq('student_id', userId!).gte('date', from),
      ])
      if (assignments.error) throw assignments.error
      if (checks.error) throw checks.error
      if (absences.error) throw absences.error
      const statusOf = new Map(checks.data.map((c) => [c.assignment_id, c.status as HomeworkStatus]))
      const absent = new Set(absences.data.map((a) => `${a.class_id}|${a.date}`))
      return assignments.data.map((a) => ({
        id: a.id,
        title: a.title,
        memo: a.memo,
        className: a.classes?.name ?? '',
        date: a.due_date,
        status: statusOf.get(a.id) ?? null,
        absent: absent.has(`${a.class_id}|${a.due_date}`),
      }))
    },
  })
}
