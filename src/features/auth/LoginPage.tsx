import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSession } from '@/stores/session'
import { useStaffLogin, useStaffSignUp, useStudentLogin } from './queries'

export function LoginPage() {
  const { session, member, status } = useSession()
  if (status === 'loading') return null
  if (session) return <Navigate to={member ? '/dashboard' : '/onboarding'} replace />

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <h1 className="text-3xl font-bold text-primary">ClassLog</h1>
      <Card className="w-full max-w-sm rounded-xl">
        <CardContent>
          <Tabs defaultValue="student">
            <TabsList className="mb-4 w-full">
              <TabsTrigger value="student">학생</TabsTrigger>
              <TabsTrigger value="staff">원장·선생님</TabsTrigger>
            </TabsList>
            <TabsContent value="student">
              <StudentForm />
            </TabsContent>
            <TabsContent value="staff">
              <StaffForm />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </main>
  )
}

function StudentForm() {
  const login = useStudentLogin()
  const [code, setCode] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    login.mutate(code)
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="code">학생 코드</Label>
        <Input
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={8}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="h-12 text-center font-mono text-xl tracking-[0.3em]"
          required
        />
      </div>
      {login.error && <p className="text-sm text-destructive">{login.error.message}</p>}
      <Button type="submit" size="lg" className="h-11" disabled={login.isPending || code.trim().length < 8}>
        로그인
      </Button>
    </form>
  )
}

function StaffForm() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const login = useStaffLogin()
  const signUp = useStaffSignUp()
  const action = mode === 'login' ? login : signUp
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    action.mutate({ email: String(form.get('email')), password: String(form.get('password')) })
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">이메일</Label>
        <Input id="email" name="email" type="email" autoComplete="email" className="h-11" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">비밀번호</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          minLength={6}
          className="h-11"
          required
        />
      </div>
      {action.error && <p className="text-sm text-destructive">{action.error.message}</p>}
      <Button type="submit" size="lg" className="h-11" disabled={action.isPending}>
        {mode === 'login' ? '로그인' : '가입하기'}
      </Button>
      <Button type="button" variant="link" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
        {mode === 'login' ? '계정 만들기' : '이미 계정이 있어요'}
      </Button>
    </form>
  )
}
