import AsyncStorage from '@react-native-async-storage/async-storage'
import { colorScheme } from 'nativewind'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type Theme = 'light' | 'dark' | 'system'

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

// 선택한 테마를 기기에 저장하고 NativeWind에 적용한다. system이면 기기 설정을 따른다
export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => {
        colorScheme.set(theme)
        set({ theme })
      },
    }),
    {
      name: 'classlog-theme',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => colorScheme.set(state?.theme ?? 'system'),
    },
  ),
)
