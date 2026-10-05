import { Redirect } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { homeRoute, useSession } from '@/stores/session'

type Home = ReturnType<typeof homeRoute>

// 화면 묶음(레이아웃)의 문지기. 로그인 상태상 가야 할 곳이 expected가 아니면 그쪽으로 보낸다
export function useGuard(expected: Home) {
  const s = useSession()
  if (s.status === 'loading') return <Splash />
  const home = homeRoute(s)
  return home === expected ? null : <Redirect href={home} />
}

export function Splash() {
  return (
    <View className="flex-1 items-center justify-center bg-background">
      <ActivityIndicator />
    </View>
  )
}
