import { ScrollView } from 'react-native'
import { EmptyState } from '@/components/EmptyState'
import { Text } from '@/components/ui/text'

// ponytail: M3~M6에서 각 기능 화면으로 교체
export function Placeholder({ title }: { title: string }) {
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 p-4 md:p-8">
      <Text className="text-2xl font-bold">{title}</Text>
      <EmptyState emoji="🛠️" title="준비 중이에요" />
    </ScrollView>
  )
}
