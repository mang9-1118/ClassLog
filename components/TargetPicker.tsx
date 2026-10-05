import { Pressable, View } from 'react-native'
import { Label } from '@/components/ui/label'
import { Text } from '@/components/ui/text'
import { useClasses } from '@/features/classes/queries'
import { cn } from '@/lib/utils'

// 일정·공지 대상: 학원 전체(null) 또는 반 하나
export function TargetPicker({ value, onChange }: { value: string | null; onChange: (classId: string | null) => void }) {
  const classes = useClasses()
  const options = [{ id: null, name: '학원 전체' }, ...(classes.data ?? []).map((c) => ({ id: c.id, name: c.name }))]
  return (
    <View className="gap-2">
      <Label>대상</Label>
      <View className="flex-row flex-wrap gap-2">
        {options.map((o) => (
          <Chip key={o.id ?? 'all'} label={o.name} on={value === o.id} onPress={() => onChange(o.id)} />
        ))}
      </View>
    </View>
  )
}

export function Chip({ label, on, onPress, color }: { label: string; on: boolean; onPress: () => void; color?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      aria-checked={on}
      accessibilityLabel={label}
      style={on && color ? { backgroundColor: color, borderColor: color } : undefined}
      className={cn('h-10 justify-center rounded-xl border border-border px-4 active:opacity-70', on && !color && 'border-primary bg-primary')}
    >
      <Text className={cn('text-sm font-medium', on && 'text-white')}>{label}</Text>
    </Pressable>
  )
}
