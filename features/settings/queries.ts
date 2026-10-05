import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'

const academyId = () => useSession.getState().member!.academyId

export function useTeacherCode() {
  return useQuery({
    queryKey: ['teacher-code'],
    queryFn: async () => {
      const { data, error } = await supabase.from('teacher_codes').select('code').eq('academy_id', academyId()).single()
      if (error) throw error
      return data.code
    },
  })
}

export function useRegenerateTeacherCode() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('regenerate_teacher_code', { p_academy_id: academyId() })
      if (error) throw new Error(error.message)
      return data
    },
    onSuccess: (code) => qc.setQueryData(['teacher-code'], code),
  })
}

export function useRenameAcademy() {
  return useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase.from('academies').update({ name }).eq('id', academyId())
      if (error) throw new Error(error.message)
      await useSession.getState().refresh() // 사이드바의 학원 이름 갱신
    },
  })
}

// 원장이 선생님을 내보낸다: 학원 소속만 해제 (계정·쓴 공지는 남음)
export function useRemoveTeacher() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.from('academy_members').delete().eq('academy_id', academyId()).eq('user_id', userId).eq('role', 'teacher')
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}
