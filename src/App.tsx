import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import '@/lib/supabase'

// ponytail: M0 확인용 화면. M2에서 라우팅과 역할별 레이아웃으로 교체
export default function App() {
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-6 p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <h1 className="text-3xl font-bold text-primary">ClassLog</h1>
      <div className="w-full rounded-xl bg-card p-6 shadow-sm">
        <p className="text-muted-foreground">수업의 모든 과정과 성취를 차곡차곡</p>
        <div className="mt-4 flex gap-2">
          <Button>수업 시작</Button>
          <span className="inline-flex items-center rounded-xl bg-streak px-3 text-sm font-semibold text-streak-foreground">🔥 3회 연속</span>
        </div>
      </div>
    </main>
  )
}
