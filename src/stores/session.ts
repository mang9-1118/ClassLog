import type { Session } from '@supabase/supabase-js'
import { toast } from 'sonner'
import { create } from 'zustand'
import type { Database } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

export type Role = Database['public']['Enums']['member_role']

export interface Member {
  academyId: string
  academyName: string
  userId: string
  role: Role
  name: string
}

interface SessionState {
  status: 'loading' | 'ready'
  session: Session | null
  member: Member | null // 소속 학원. P0는 계정 하나 = 학원 하나
  refreshMember: () => Promise<void>
}

async function fetchMember(userId: string): Promise<Member | null> {
  const { data, error } = await supabase
    .from('academy_members')
    .select('academy_id, role, name, academies(name)')
    .eq('user_id', userId)
    .is('left_at', null)
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return { academyId: data.academy_id, academyName: data.academies?.name ?? '', userId, role: data.role, name: data.name }
}

export const useSession = create<SessionState>()((set, get) => ({
  status: 'loading',
  session: null,
  member: null,
  refreshMember: async () => {
    const session = get().session
    try {
      set({ member: session ? await fetchMember(session.user.id) : null, status: 'ready' })
    } catch {
      toast.error('학원 정보를 불러오지 못했어요. 새로고침해 주세요.')
      set({ member: null, status: 'ready' })
    }
  },
}))

export const isStaff = (role: Role | undefined) => role === 'owner' || role === 'teacher'

supabase.auth.onAuthStateChange((_event, session) => {
  const { session: prev, status } = useSession.getState()
  const userChanged = prev?.user.id !== session?.user.id
  // 사용자가 바뀌면 소속을 다시 불러올 때까지 loading으로 둬서 온보딩 화면이 잠깐 보이지 않게 한다
  useSession.setState(userChanged ? { session, member: null, status: 'loading' } : { session })
  if (status === 'loading' || userChanged) {
    // 콜백 안에서 바로 supabase를 호출하면 auth 잠금과 교착될 수 있어 다음 틱으로 미룬다
    setTimeout(() => void useSession.getState().refreshMember())
  }
})
