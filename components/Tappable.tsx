import type { ReactNode } from 'react'
import { Pressable } from 'react-native'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'

// 값 자체를 누르면 편집·동작이 열리는 텍스트. 별도 아이콘 버튼을 늘어놓지 않는다(CLAUDE.md UI 규칙).
// 웹(확인용)에서는 hover/focus 시 밑줄·볼드·글자색 강조, 폰에서는 누르는 동안 흐려진다
export function Tappable({
  children,
  onPress,
  className,
  label,
}: {
  children: ReactNode
  onPress: () => void
  className?: string
  label?: string
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} className="group self-start active:opacity-50">
      <Text
        className={cn(
          'underline-offset-4 web:group-hover:font-semibold web:group-hover:text-foreground web:group-hover:underline web:group-focus-visible:font-semibold web:group-focus-visible:underline',
          className,
        )}
      >
        {children}
      </Text>
    </Pressable>
  )
}
