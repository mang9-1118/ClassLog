import { Redirect } from 'expo-router'
import { Splash } from '@/components/Guard'
import { homeRoute, useSession } from '@/stores/session'

// 앱 진입점: 로그인 상태에 맞는 화면으로 보낸다
export default function Index() {
  const s = useSession()
  if (s.status === 'loading') return <Splash />
  return <Redirect href={homeRoute(s)} />
}
