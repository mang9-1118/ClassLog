import { useState } from 'react'
import { View } from 'react-native'
import { FormScreen } from '@/components/FormScreen'
import { useGuard } from '@/components/Guard'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import { signOut } from '@/features/auth/queries'
import { useSession } from '@/stores/session'

// 개설 신청 후 개발자 승인을 기다리는 원장
export default function PendingScreen() {
  const member = useSession((s) => s.member)
  const refresh = useSession((s) => s.refresh)
  const [checking, setChecking] = useState(false)
  const redirect = useGuard('/pending')
  if (redirect) return redirect

  const check = async () => {
    setChecking(true)
    await refresh()
    setChecking(false)
  }

  return (
    <FormScreen
      headerRight={
        <Button variant="ghost" onPress={signOut}>
          <Text>로그아웃</Text>
        </Button>
      }
    >
      <View className="w-full max-w-sm items-center gap-4 self-center rounded-xl bg-card p-8">
        <Text className="text-5xl">⏳</Text>
        <Text className="text-xl font-bold">{member?.academyName}</Text>
        <Text className="text-center text-muted-foreground">개설 신청이 접수됐어요.{'\n'}승인되면 바로 시작할 수 있어요.</Text>
        <Button variant="outline" className="h-12 w-full rounded-xl" disabled={checking} onPress={check}>
          <Text>승인 여부 확인</Text>
        </Button>
      </View>
    </FormScreen>
  )
}
