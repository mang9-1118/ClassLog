import { Stack } from 'expo-router'

// 상세 주소로 바로 들어오거나 새로고침해도 목록을 아래에 깔아 뒤로가기 버튼이 생기게 한다
export const unstable_settings = { initialRouteName: 'index' }

// 반 목록 → 반 상세 → 학생 상세. 목록은 자체 제목을 쓰고, 상세부터 뒤로가기 헤더를 보인다
export default function ClassesLayout() {
  return (
    <Stack screenOptions={{ headerShadowVisible: false, headerBackTitle: '뒤로' }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="[id]" options={{ title: '' }} />
      <Stack.Screen name="student/[id]" options={{ title: '' }} />
    </Stack>
  )
}
