import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemeToggle } from '@/components/ThemeToggle'

// 로그인·온보딩처럼 입력칸이 있는 단독 화면. 키보드가 올라와도 입력칸이 가리지 않게 한다
export function FormScreen({ children, headerRight }: { children: ReactNode; headerRight?: ReactNode }) {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-end gap-1 px-4">
        {headerRight}
        <ThemeToggle />
      </View>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="grow justify-center gap-6 p-4" keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
