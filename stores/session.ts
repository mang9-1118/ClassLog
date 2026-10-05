import type { Session } from '@supabase/supabase-js'
import { Alert } from 'react-native'
import { create } from 'zustand'
import type { Database } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

export type Role = Database['public']['Enums']['member_role']
type AcademyStatus = Database['public']['Enums']['academy_status']

export interface Member {
  academyId: string
  academyName: string
  academyStatus: AcademyStatus
  userId: string
  role: Role
  name: string
}

interface SessionState {
  status: 'loading' | 'ready'
  session: Session | null
  member: Member | null // 소속 학원. P0는 계정 하나 = 학원 하나
  isAdmin: boolean // 개발자 계정(platform_admins)
  refresh: () => Promise<void>
}

async function fetchProfile(userId: string): Promise<Pick<SessionState, 'member' | 'isAdmin'>> {
  const [memberRes, adminRes] = await Promise.all([
    supabase
      .from('academy_members')
      .select('academy_id, role, name, academies(name, status)')
      .eq('user_id', userId)
      .is('left_at', null)
      .limit(1)
      .maybeSingle(),
    supabase.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle(),
  ])
  if (memberRes.error) throw memberRes.error
  if (adminRes.error) throw adminRes.error
  const m = memberRes.data
  return {
    isAdmin: !!adminRes.data,
    member:
      m && m.academies
        ? { academyId: m.academy_id, academyName: m.academies.name, academyStatus: m.academies.status, userId, role: m.role, name: m.name }
        : null,
  }
}

export const useSession = create<SessionState>()((set, get) => ({
  status: 'loading',
  session: null,
  member: null,
  isAdmin: false,
  refresh: async () => {
    const session = get().session
    try {
      set({ ...(session ? await fetchProfile(session.user.id) : { member: null, isAdmin: false }), status: 'ready' })
    } catch {
      Alert.alert('학원 정보를 불러오지 못했어요', '앱을 다시 열어 주세요.')
      set({ member: null, isAdmin: false, status: 'ready' })
    }
  },
}))

export const isStaff = (role: Role | undefined) => role === 'owner' || role === 'teacher'

// 로그인 상태에 따라 가야 할 화면. 각 화면은 자기 자리가 아니면 여기로 보낸다
export function homeRoute(s: Pick<SessionState, 'session' | 'member' | 'isAdmin'>) {
  if (!s.session) return '/login' as const
  if (s.isAdmin) return '/admin' as const
  if (!s.member) return '/onboarding' as const
  if (s.member.academyStatus !== 'approved') return '/pending' as const
  return isStaff(s.member.role) ? ('/teacher' as const) : ('/student' as const)
}

supabase.auth.onAuthStateChange((_event, session) => {
  const { session: prev, status } = useSession.getState()
  const userChanged = prev?.user.id !== session?.user.id
  // 사용자가 바뀌면 다시 불러올 때까지 loading으로 둬서 엉뚱한 화면이 잠깐 보이지 않게 한다
  useSession.setState(userChanged ? { session, member: null, isAdmin: false, status: 'loading' } : { session })
  if (status === 'loading' || userChanged) {
    // 콜백 안에서 바로 supabase를 호출하면 auth 잠금과 교착될 수 있어 다음 틱으로 미룬다
    setTimeout(() => void useSession.getState().refresh())
  }
})
