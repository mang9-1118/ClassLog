import { Navigate, Route, Routes } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { AppLayout, RequireRole } from '@/components/layout/AppLayout'
import { LoginPage } from '@/features/auth/LoginPage'
import { OnboardingPage } from '@/features/auth/OnboardingPage'
import { isStaff, useSession } from '@/stores/session'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/calendar" element={<Placeholder title="캘린더" />} />
        <Route path="/notices" element={<Placeholder title="공지사항" />} />
        <Route element={<RequireRole roles={['owner', 'teacher']} />}>
          <Route path="/classes" element={<Placeholder title="반 관리" />} />
        </Route>
        <Route element={<RequireRole roles={['owner']} />}>
          <Route path="/settings" element={<Placeholder title="학원 설정" />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

// ponytail: M3~M6에서 각 기능 페이지로 교체
function Dashboard() {
  const role = useSession((s) => s.member?.role)
  return <Placeholder title={isStaff(role) ? '오늘 수업' : '오늘 할 숙제'} />
}

function Placeholder({ title }: { title: string }) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{title}</h1>
      <EmptyState emoji="🛠️" title="준비 중이에요" />
    </div>
  )
}
