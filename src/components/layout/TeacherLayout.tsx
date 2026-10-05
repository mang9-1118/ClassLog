import { LogOut, Menu } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { signOut } from '@/features/auth/queries'
import { cn } from '@/lib/utils'
import type { Member } from '@/stores/session'
import { TEACHER_NAV } from './nav'

// 태블릿·PC는 좌측 고정 사이드바, 모바일(md 미만)은 햄버거 → Sheet
export function TeacherLayout({ member }: { member: Member }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-svh">
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r bg-sidebar md:block">
        <SidebarContent member={member} />
      </aside>

      <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/90 px-2 backdrop-blur md:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="메뉴 열기">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 bg-sidebar p-0">
            <SheetTitle className="sr-only">메뉴</SheetTitle>
            <SidebarContent member={member} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <span className="font-semibold">{member.academyName}</span>
      </header>

      <main className="p-4 md:ml-60 md:p-8">
        <Outlet />
      </main>
    </div>
  )
}

function SidebarContent({ member, onNavigate }: { member: Member; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div className="px-2 py-3">
        <div className="text-lg font-bold text-primary">ClassLog</div>
        <div className="truncate text-sm text-muted-foreground">{member.academyName}</div>
      </div>
      <nav className="flex flex-1 flex-col gap-1">
        {TEACHER_NAV.filter((item) => item.roles.includes(member.role)).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex h-11 items-center gap-3 rounded-xl px-3 font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                isActive && 'bg-sidebar-accent text-sidebar-accent-foreground',
              )
            }
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="flex items-center gap-1 border-t pt-3">
        <span className="flex-1 truncate px-2 text-sm">
          {member.name} <span className="text-muted-foreground">{member.role === 'owner' ? '원장' : '선생님'}</span>
        </span>
        <ThemeToggle />
        <Button variant="ghost" size="icon" onClick={signOut} aria-label="로그아웃" title="로그아웃">
          <LogOut />
        </Button>
      </div>
    </div>
  )
}
