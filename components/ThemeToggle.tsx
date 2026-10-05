import { Moon, Sun } from 'lucide-react-native'
import { useColorScheme } from 'nativewind'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { useThemeStore } from '@/stores/theme'

// 라이트 ↔ 다크 두 단계. 한 번도 고르지 않았으면 기기 설정을 따른다
export function ThemeToggle() {
  const setTheme = useThemeStore((s) => s.setTheme)
  const dark = useColorScheme().colorScheme === 'dark'
  return (
    <Button
      variant="ghost"
      size="icon"
      onPress={() => setTheme(dark ? 'light' : 'dark')}
      accessibilityLabel={dark ? '다크 모드 끄기' : '다크 모드 켜기'}
    >
      <Icon as={dark ? Sun : Moon} size={20} />
    </Button>
  )
}
