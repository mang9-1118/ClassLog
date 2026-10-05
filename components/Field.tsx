import type { ComponentProps } from 'react'
import { View } from 'react-native'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

// 라벨 + 입력칸. 웹 확인(Playwright)에서 라벨로 찾을 수 있게 nativeID로 연결한다
export function Field({ id, label, className, ...props }: { id: string; label: string } & ComponentProps<typeof Input>) {
  return (
    <View className="gap-2">
      <Label nativeID={id}>{label}</Label>
      <Input aria-labelledby={id} accessibilityLabel={label} className={cn('h-12 rounded-xl', className)} {...props} />
    </View>
  )
}

export function ErrorText({ error }: { error: Error | null }) {
  if (!error) return null
  return <Label className="text-destructive">{error.message}</Label>
}
