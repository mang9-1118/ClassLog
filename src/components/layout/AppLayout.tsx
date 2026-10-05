import { Navigate, Outlet } from 'react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { isStaff, useSession, type Role } from '@/stores/session'
import { StudentLayout } from './StudentLayout'
import { TeacherLayout } from './TeacherLayout'

// 로그인·소속 확인 후 역할별 레이아웃을 고른다
export function AppLayout() {
  const { status, session, member } = useSession()
  if (status === 'loading') return <PageSkeleton />
  if (!session) return <Navigate to="/login" replace />
  if (!member) return <Navigate to="/onboarding" replace />
  return isStaff(member.role) ? <TeacherLayout member={member} /> : <StudentLayout member={member} />
}

export function RequireRole({ roles }: { roles: Role[] }) {
  const role = useSession((s) => s.member?.role)
  return role && roles.includes(role) ? <Outlet /> : <Navigate to="/dashboard" replace />
}

function PageSkeleton() {
  return (
    <div className="flex min-h-svh gap-6 p-4 md:p-8">
      <Skeleton className="hidden h-[calc(100svh-4rem)] w-52 rounded-xl md:block" />
      <div className="flex flex-1 flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    </div>
  )
}
