import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'

export interface Notice {
  id: string
  title: string
  body: string
  classId: string | null // null = 학원 전체
  className: string | null
  authorName: string | null
  createdAt: string
  updatedAt: string
}

export interface NoticeInput {
  title: string
  body: string
  classId: string | null
}

const academyId = () => useSession.getState().member!.academyId

// 최신순. 학생은 RLS로 학원 전체·자기 반 공지만 받는다
export function useNotices() {
  return useQuery({
    queryKey: ['notices'],
    queryFn: async (): Promise<Notice[]> => {
      const [notices, staff] = await Promise.all([
        supabase.from('notices').select('id, title, body, class_id, author_id, created_at, updated_at, classes(name)').order('created_at', { ascending: false }).limit(100),
        // 작성자 이름. 내보낸 선생님은 명단에 없어 이름이 비어 있을 수 있다
        supabase.from('academy_members').select('user_id, name').eq('academy_id', academyId()).in('role', ['owner', 'teacher']),
      ])
      if (notices.error) throw notices.error
      if (staff.error) throw staff.error
      const nameOf = new Map(staff.data.map((m) => [m.user_id, m.name]))
      return notices.data.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        classId: n.class_id,
        className: n.classes?.name ?? null,
        authorName: n.author_id ? (nameOf.get(n.author_id) ?? null) : null,
        createdAt: n.created_at,
        updatedAt: n.updated_at,
      }))
    },
  })
}

export function useSaveNotice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, title, body, classId }: NoticeInput & { id?: string }) => {
      const row = { title: title.trim(), body: body.trim(), class_id: classId }
      const { error } = id
        ? await supabase.from('notices').update({ ...row, updated_at: new Date().toISOString() }).eq('id', id)
        : await supabase.from('notices').insert({ ...row, academy_id: academyId() })
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notices'] }),
  })
}

export function useDeleteNotice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('notices').delete().eq('id', id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notices'] }),
  })
}
