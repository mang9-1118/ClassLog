import { Stack } from 'expo-router'

// 전체 학생 목록 → 학생 상세 (원장·선생님. 학생 추가는 원장만)
export default function StudentsLayout() {
  return (
    <Stack screenOptions={{ headerShadowVisible: false, headerBackTitle: '뒤로' }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="[id]" options={{ title: '' }} />
    </Stack>
  )
}
