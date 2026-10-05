import type { FormEvent } from 'react'
import { Navigate } from 'react-router'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useSession } from '@/stores/session'
import { signOut, useCreateAcademy, useJoinAcademy } from './queries'

const field = (form: FormData, name: string) => String(form.get(name) ?? '').trim()

export function OnboardingPage() {
  const { session, member, status } = useSession()
  const create = useCreateAcademy()
  const join = useJoinAcademy()

  if (status === 'loading') return null
  if (!session) return <Navigate to="/login" replace />
  if (member) return <Navigate to="/dashboard" replace />

  const onCreate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    create.mutate({ academyName: field(form, 'academyName'), myName: field(form, 'myName') })
  }
  const onJoin = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    join.mutate({ code: field(form, 'code'), myName: field(form, 'myName') })
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-3xl flex-col justify-center gap-6 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-primary">ClassLog</h1>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button variant="ghost" onClick={signOut}>로그아웃</Button>
        </div>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="rounded-xl">
          <CardHeader>
            <CardTitle>학원 만들기</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={onCreate} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="academyName">학원 이름</Label>
                <Input id="academyName" name="academyName" maxLength={50} className="h-11" required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="ownerName">내 이름</Label>
                <Input id="ownerName" name="myName" maxLength={30} className="h-11" required />
              </div>
              {create.error && <p className="text-sm text-destructive">{create.error.message}</p>}
              <Button type="submit" size="lg" className="h-11" disabled={create.isPending}>만들기</Button>
            </form>
          </CardContent>
        </Card>
        <Card className="rounded-xl">
          <CardHeader>
            <CardTitle>선생님으로 합류</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={onJoin} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="teacherCode">초대 코드</Label>
                <Input
                  id="teacherCode"
                  name="code"
                  maxLength={8}
                  autoComplete="off"
                  autoCapitalize="characters"
                  className="h-11 font-mono uppercase tracking-widest"
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="teacherName">내 이름</Label>
                <Input id="teacherName" name="myName" maxLength={30} className="h-11" required />
              </div>
              {join.error && <p className="text-sm text-destructive">{join.error.message}</p>}
              <Button type="submit" size="lg" variant="outline" className="h-11" disabled={join.isPending}>합류하기</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
