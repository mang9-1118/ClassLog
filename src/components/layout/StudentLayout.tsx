import { LogOut } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { signOut } from '@/features/auth/queries'
import { cn } from '@/lib/utils'
import type { Member } from '@/stores/session'
import { STUDENT_NAV } from './nav'

// 모바일 우선: 상단 헤더 + 하단 고정 탭바
export function StudentLayout({ member }: { member: Member }) {
  return (
    <div className="mx-auto min-h-svh max-w-lg">
      <header className="sticky top-0 z-10 flex h-14 items-center gap-1 bg-background/90 px-4 backdrop-blur">
        <div className="flex-1 truncate">
          <span className="font-semibold">{member.name}</span>
          <span className="ml-2 text-sm text-muted-foreground">{member.academyName}</span>
        </div>
        <ThemeToggle />
        <Button variant="ghost" size="icon" onClick={signOut} aria-label="로그아웃" title="로그아웃">
          <LogOut />
        </Button>
      </header>

      <main className="px-4 pt-2 pb-24">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-lg">
          {STUDENT_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors',
                  isActive && 'text-primary',
                )
              }
            >
              <Icon className="size-6" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
