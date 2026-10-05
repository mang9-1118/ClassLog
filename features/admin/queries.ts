import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

const KEY = ['admin', 'academies'] as const

export interface AcademyRow {
  id: string
  name: string
  status: 'pending' | 'approved'
  createdAt: string
  ownerName: string
  contact: string
  address: string
}

// 개발자만 모든 학원과 신청 정보를 읽을 수 있다 (RLS: is_admin)
export function useAcademies(enabled: boolean) {
  return useQuery({
    queryKey: KEY,
    enabled,
    queryFn: async (): Promise<AcademyRow[]> => {
      const { data, error } = await supabase
        .from('academies')
        .select('id, name, status, created_at, academy_requests(contact, address), academy_members(name, role)')
        .order('created_at', { ascending: false })
      if (error) throw error
      return data.map((a) => ({
        id: a.id,
        name: a.name,
        status: a.status,
        createdAt: a.created_at,
        ownerName: a.academy_members.find((m) => m.role === 'owner')?.name ?? '',
        contact: a.academy_requests?.contact ?? '',
        address: a.academy_requests?.address ?? '',
      }))
    },
  })
}

function useAdminAction(fn: 'approve_academy' | 'reject_academy') {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (academyId: string) => {
      const { error } = await supabase.rpc(fn, { p_academy_id: academyId })
      if (error) throw new Error(error.message)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export const useApprove = () => useAdminAction('approve_academy')
export const useReject = () => useAdminAction('reject_academy')
