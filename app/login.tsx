import { useState } from 'react'
import { View } from 'react-native'
import { ErrorText, Field } from '@/components/Field'
import { FormScreen } from '@/components/FormScreen'
import { useGuard } from '@/components/Guard'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Text } from '@/components/ui/text'
import { useStaffLogin, useStaffSignUp, useStudentLogin } from '@/features/auth/queries'

export default function LoginScreen() {
  const [tab, setTab] = useState('student')
  const redirect = useGuard('/login')
  if (redirect) return redirect

  return (
    <FormScreen>
      <Text className="text-center text-4xl font-bold text-primary">ClassLog</Text>
      <Card className="w-full max-w-sm self-center rounded-xl">
        <CardContent>
          <Tabs value={tab} onValueChange={setTab} className="gap-4">
            <TabsList className="h-11 w-full">
              <TabsTrigger value="student" className="h-9 flex-1">
                <Text>학생</Text>
              </TabsTrigger>
              <TabsTrigger value="staff" className="h-9 flex-1">
                <Text>원장·선생님</Text>
              </TabsTrigger>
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
    </FormScreen>
  )
}

function StudentForm() {
  const login = useStudentLogin()
  const [code, setCode] = useState('')
  const ready = code.trim().length === 8
  return (
    <View className="gap-4">
      <Field
        id="student-code"
        label="학생 코드"
        value={code}
        onChangeText={(t) => setCode(t.toUpperCase())}
        maxLength={8}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        className="text-center font-mono text-xl tracking-[6px]"
        onSubmitEditing={() => ready && login.mutate(code)}
      />
      <ErrorText error={login.error} />
      <Button className="h-12 rounded-xl" disabled={login.isPending || !ready} onPress={() => login.mutate(code)}>
        <Text>로그인</Text>
      </Button>
    </View>
  )
}

function StaffForm() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const login = useStaffLogin()
  const signUp = useStaffSignUp()
  const action = mode === 'login' ? login : signUp
  const submit = () => action.mutate({ email, password })
  return (
    <View className="gap-4">
      <Field
        id="email"
        label="이메일"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <Field
        id="password"
        label="비밀번호"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        textContentType={mode === 'login' ? 'password' : 'newPassword'}
        onSubmitEditing={submit}
      />
      <ErrorText error={action.error} />
      <Button className="h-12 rounded-xl" disabled={action.isPending || !email || password.length < 6} onPress={submit}>
        <Text>{mode === 'login' ? '로그인' : '가입하기'}</Text>
      </Button>
      <Button variant="link" onPress={() => setMode(mode === 'login' ? 'signup' : 'login')}>
        <Text>{mode === 'login' ? '계정 만들기' : '이미 계정이 있어요'}</Text>
      </Button>
    </View>
  )
}
