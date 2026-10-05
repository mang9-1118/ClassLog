import { CalendarDays, GraduationCap, House, LayoutDashboard, Megaphone, Settings, Users, type LucideIcon } from 'lucide-react-native'
import type { Role } from '@/stores/session'

export interface NavItem {
  name: string // app/ 아래 파일 이름
  label: string
  icon: LucideIcon
  roles?: Role[] // 없으면 모두
}

export const TEACHER_NAV: NavItem[] = [
  { name: 'index', label: '대시보드', icon: LayoutDashboard },
  { name: 'classes', label: '반 관리', icon: Users },
  { name: 'students', label: '학생 관리', icon: GraduationCap },
  { name: 'calendar', label: '캘린더', icon: CalendarDays },
  { name: 'notices', label: '공지사항', icon: Megaphone },
  { name: 'settings', label: '학원 설정', icon: Settings, roles: ['owner'] },
]

export const STUDENT_NAV: NavItem[] = [
  { name: 'index', label: '홈', icon: House },
  { name: 'calendar', label: '캘린더', icon: CalendarDays },
  { name: 'notices', label: '공지', icon: Megaphone },
]
