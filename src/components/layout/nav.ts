import { CalendarDays, House, LayoutDashboard, Megaphone, Settings, Users, type LucideIcon } from 'lucide-react'
import type { Role } from '@/stores/session'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  roles: Role[]
}

export const TEACHER_NAV: NavItem[] = [
  { to: '/dashboard', label: '대시보드', icon: LayoutDashboard, roles: ['owner', 'teacher'] },
  { to: '/classes', label: '반 관리', icon: Users, roles: ['owner', 'teacher'] },
  { to: '/calendar', label: '캘린더', icon: CalendarDays, roles: ['owner', 'teacher'] },
  { to: '/notices', label: '공지사항', icon: Megaphone, roles: ['owner', 'teacher'] },
  { to: '/settings', label: '학원 설정', icon: Settings, roles: ['owner'] },
]

export const STUDENT_NAV: NavItem[] = [
  { to: '/dashboard', label: '홈', icon: House, roles: ['student'] },
  { to: '/calendar', label: '캘린더', icon: CalendarDays, roles: ['student'] },
  { to: '/notices', label: '공지', icon: Megaphone, roles: ['student'] },
]
