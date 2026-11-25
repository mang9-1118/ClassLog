import { Stack } from 'expo-router'

// 상세 주소로 바로 들어오거나 새로고침해도 목록을 아래에 깔아 뒤로가기 버튼이 생기게 한다
export const unstable_settings = { initialRouteName: 'index' }

// 전체 학생 목록 → 학생 상세 (원장·선생님. 학생 추가는 원장만)
export default function StudentsLayout() {
  return (
    <Stack screenOptions={{ headerShadowVisible: false, headerBackTitle: '뒤로' }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="[id]" options={{ title: '' }} />
    </Stack>
  )
}
