import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Database } from '@/lib/database.types'
import { addDays } from '@/lib/date'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'

export type EventKind = Database['public']['Enums']['event_kind']

export const KINDS: { value: EventKind; label: string; color: string }[] = [
  { value: 'exam', label: '시험', color: '#EF4444' },
  { value: 'cancel', label: '휴강', color: '#64748B' },
  { value: 'makeup', label: '보강', color: '#4F46E5' },
  { value: 'etc', label: '기타', color: '#F59E0B' },
]
export const HOMEWORK_COLOR = '#10B981'
export const kindOf = (k: EventKind) => KINDS.find((x) => x.value === k)!

export interface CalendarEvent {
  id: string
  title: string
  kind: EventKind
  date: string
  time: string | null // 'HH:MM'
  memo: string | null
  classId: string | null // null = 학원 전체
  className: string | null
}

export interface DueHomework {
  id: string
  title: string
  date: string
  className: string
}

const academyId = () => useSession.getState().member!.academyId

// 달력에 보이는 범위(앞뒤 주 포함)의 일정과 숙제 마감. 학생은 RLS로 자기 반·학원 전체만 받는다
export function useMonth(month: string /* 'YYYY-MM' */) {
  const from = addDays(`${month}-01`, -7)
  const to = addDays(`${month}-01`, 42)
  return useQuery({
    queryKey: ['calendar', month],
    queryFn: async () => {
      const [events, homework] = await Promise.all([
        supabase.from('events').select('id, title, kind, date, time, memo, class_id, classes(name)').gte('date', from).lte('date', to).order('time', { nullsFirst: true }),
        supabase.from('assignments').select('id, title, due_date, classes(name)').gte('due_date', from).lte('due_date', to),
      ])
      if (events.error) throw events.error
      if (homework.error) throw homework.error
      return {
        events: events.data.map(
          (e): CalendarEvent => ({
            id: e.id,
            title: e.title,
            kind: e.kind,
            date: e.date,
            time: e.time?.slice(0, 5) ?? null,
            memo: e.memo,
            classId: e.class_id,
            className: e.classes?.name ?? null,
          }),
        ),
        homework: homework.data.map((h): DueHomework => ({ id: h.id, title: h.title, date: h.due_date, className: h.classes?.name ?? '' })),
      }
    },
  })
}

export interface EventInput {
  title: string
  kind: EventKind
  date: string
  time: string | null
  memo: string | null
  classId: string | null
}

const toRow = (e: EventInput) => ({ title: e.title.trim(), kind: e.kind, date: e.date, time: e.time, memo: e.memo?.trim() || null, class_id: e.classId })

export function useSaveEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...input }: EventInput & { id?: string }) => {
      const { error } = id
        ? await supabase.from('events').update(toRow(input)).eq('id', id)
        : await supabase.from('events').insert({ ...toRow(input), academy_id: academyId() })
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['calendar'] }),
  })
}

export function useDeleteEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('events').delete().eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['calendar'] }),
  })
}
