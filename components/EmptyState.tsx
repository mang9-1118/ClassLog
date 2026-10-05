import { View } from 'react-native'
import { Text } from '@/components/ui/text'

export function EmptyState({ emoji, title }: { emoji: string; title: string }) {
  return (
    <View className="items-center gap-3 rounded-xl border border-dashed border-border bg-card/50 px-6 py-12">
      <Text className="text-5xl">{emoji}</Text>
      <Text className="text-center font-medium text-muted-foreground">{title}</Text>
    </View>
  )
}
