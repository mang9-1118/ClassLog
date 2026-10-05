import { useState } from 'react'
import { View } from 'react-native'
import { ErrorText, Field } from '@/components/Field'
import { FormScreen } from '@/components/FormScreen'
import { useGuard } from '@/components/Guard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Text } from '@/components/ui/text'
import { signOut, useApplyAcademy, useJoinAcademy, type AcademyApplication } from '@/features/auth/queries'

// 소속이 없는 원장·선생님: 학원 개설 신청 또는 선생님 초대 코드로 합류
export default function OnboardingScreen() {
  const redirect = useGuard('/onboarding')
  if (redirect) return redirect

  return (
    <FormScreen
      headerRight={
        <Button variant="ghost" onPress={signOut}>
          <Text>로그아웃</Text>
        </Button>
      }
    >
      <View className="w-full max-w-3xl gap-4 self-center md:flex-row">
        <ApplyCard />
        <JoinCard />
      </View>
    </FormScreen>
  )
}

function ApplyCard() {
  const apply = useApplyAcademy()
  const [form, setForm] = useState<AcademyApplication>({ academyName: '', myName: '', contact: '', address: '' })
  const set = (key: keyof AcademyApplication) => (value: string) => setForm((f) => ({ ...f, [key]: value }))
  const ready = Object.values(form).every((v) => v.trim())
  return (
    <Card className="rounded-xl md:flex-1">
      <CardHeader>
        <CardTitle>학원 개설 신청</CardTitle>
      </CardHeader>
      <CardContent className="gap-4">
        <Field id="academy-name" label="학원 이름" value={form.academyName} onChangeText={set('academyName')} maxLength={50} />
        <Field id="owner-name" label="원장 이름" value={form.myName} onChangeText={set('myName')} maxLength={30} />
        <Field
          id="contact"
          label="연락처"
          value={form.contact}
          onChangeText={set('contact')}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          maxLength={30}
        />
        <Field
          id="address"
          label="학원 주소"
          value={form.address}
          onChangeText={set('address')}
          textContentType="fullStreetAddress"
          maxLength={200}
        />
        <ErrorText error={apply.error} />
        <Button className="h-12 rounded-xl" disabled={apply.isPending || !ready} onPress={() => apply.mutate(form)}>
          <Text>신청하기</Text>
        </Button>
      </CardContent>
    </Card>
  )
}

function JoinCard() {
  const join = useJoinAcademy()
  const [code, setCode] = useState('')
  const [myName, setMyName] = useState('')
  return (
    <Card className="rounded-xl md:flex-1">
      <CardHeader>
        <CardTitle>선생님으로 합류</CardTitle>
      </CardHeader>
      <CardContent className="gap-4">
        <Field
          id="teacher-code"
          label="초대 코드"
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          maxLength={8}
          autoCapitalize="characters"
          autoCorrect={false}
          className="font-mono tracking-[4px]"
        />
        <Field id="teacher-name" label="내 이름" value={myName} onChangeText={setMyName} maxLength={30} />
        <ErrorText error={join.error} />
        <Button
          variant="outline"
          className="h-12 rounded-xl"
          disabled={join.isPending || code.length < 8 || !myName.trim()}
          onPress={() => join.mutate({ code, myName })}
        >
          <Text>합류하기</Text>
        </Button>
      </CardContent>
    </Card>
  )
}
