import '@/global.css'
import '@/stores/session' // 인증 상태 구독 시작

import { PortalHost } from '@rn-primitives/portal'
import { QueryClientProvider } from '@tanstack/react-query'
import { Stack } from 'expo-router'
import { ThemeProvider } from 'expo-router/react-navigation'
import { StatusBar } from 'expo-status-bar'
import { useColorScheme } from 'nativewind'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { queryClient } from '@/lib/queryClient'
import { NAV_THEME } from '@/lib/theme'
import { useThemeStore } from '@/stores/theme'

export { ErrorBoundary } from 'expo-router'

export default function RootLayout() {
  useThemeStore() // 저장된 테마 불러오기
  const { colorScheme } = useColorScheme()
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={NAV_THEME[colorScheme ?? 'light']}>
          <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false }}>
            {/* 모달로 띄우면 다이얼로그(Portal)가 모달 아래에 그려져 안 보이므로 일반 화면으로 전환. 실수로 쓸어 닫지 않게 제스처는 끈다 */}
            <Stack.Screen name="focus/[classId]" options={{ gestureEnabled: false, animation: 'slide_from_bottom' }} />
          </Stack>
          <PortalHost />
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}
