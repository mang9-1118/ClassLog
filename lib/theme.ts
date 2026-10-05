import { DarkTheme, DefaultTheme, type Theme } from 'expo-router/react-navigation';

// global.css의 CSS 변수와 같은 값. 내비게이션 헤더·탭바처럼 className을 못 쓰는 곳에서 사용
export const THEME = {
  light: {
    background: 'hsl(210 40% 98%)',
    foreground: 'hsl(222 47% 11%)',
    card: 'hsl(0 0% 100%)',
    primary: 'hsl(243 75% 59%)',
    mutedForeground: 'hsl(215 16% 47%)',
    accent: 'hsl(226 100% 97%)',
    accentForeground: 'hsl(244 55% 41%)',
    destructive: 'hsl(0 72% 51%)',
    border: 'hsl(214 32% 91%)',
    streak: 'hsl(160 84% 39%)',
  },
  dark: {
    background: 'hsl(222 47% 11%)',
    foreground: 'hsl(210 40% 98%)',
    card: 'hsl(217 33% 17%)',
    primary: 'hsl(243 75% 59%)',
    mutedForeground: 'hsl(215 20% 65%)',
    accent: 'hsl(244 47% 34%)',
    accentForeground: 'hsl(226 100% 94%)',
    destructive: 'hsl(0 91% 71%)',
    border: 'hsl(215 25% 27%)',
    streak: 'hsl(160 84% 39%)',
  },
};

export const NAV_THEME: Record<'light' | 'dark', Theme> = {
  light: {
    ...DefaultTheme,
    colors: {
      background: THEME.light.background,
      border: THEME.light.border,
      card: THEME.light.card,
      notification: THEME.light.destructive,
      primary: THEME.light.primary,
      text: THEME.light.foreground,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      background: THEME.dark.background,
      border: THEME.dark.border,
      card: THEME.dark.card,
      notification: THEME.dark.destructive,
      primary: THEME.dark.primary,
      text: THEME.dark.foreground,
    },
  },
};
