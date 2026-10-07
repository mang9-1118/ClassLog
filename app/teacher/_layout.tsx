import { Drawer, DrawerContentScrollView, type DrawerContentComponentProps } from 'expo-router/drawer'
import { LogOut } from 'lucide-react-native'
import { useColorScheme } from 'nativewind'
import { Pressable, useWindowDimensions, View } from 'react-native'
import { useGuard } from '@/components/Guard'
import { TEACHER_NAV } from '@/components/nav'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { signOut } from '@/features/auth/queries'
import { THEME } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { useSession } from '@/stores/session'

const TABLET_WIDTH = 768

// 원장·선생님: 태블릿은 왼쪽 고정 사이드바, 폰은 서랍 메뉴
export default function TeacherLayout() {
  const { width } = useWindowDimensions()
  const { colorScheme } = useColorScheme()
  const member = useSession((s) => s.member)
  const role = member?.role
  const redirect = useGuard('/teacher')
  if (redirect) return redirect

  const tablet = width >= TABLET_WIDTH
  const theme = THEME[colorScheme ?? 'light']
  return (
    <Drawer
      drawerContent={(props) => <SidebarContent {...props} />}
      screenOptions={{
        drawerType: tablet ? 'permanent' : 'front',
        drawerStyle: { width: 240, backgroundColor: theme.card, borderRightColor: theme.border },
        headerShown: !tablet,
        headerTitle: member?.academyName ?? '', // 페이지 제목은 본문에 있으니 폰 상단 바에는 학원 이름
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.foreground,
        headerShadowVisible: false,
      }}
    >
      {TEACHER_NAV.map((item) => (
        <Drawer.Screen
          key={item.name}
          name={item.name}
          options={{ title: item.label, drawerItemStyle: item.roles && !item.roles.includes(role!) ? { display: 'none' } : undefined }}
        />
      ))}
    </Drawer>
  )
}

function SidebarContent({ state, navigation }: DrawerContentComponentProps) {
  const member = useSession((s) => s.member)!
  const active = state.routes[state.index]?.name
  return (
    <View className="flex-1">
      <DrawerContentScrollView contentContainerStyle={{ paddingHorizontal: 12, gap: 4 }}>
        <View className="px-3 pb-4 pt-2">
          <Text className="text-lg font-bold text-primary">ClassLog</Text>
          <Text className="text-sm text-muted-foreground" numberOfLines={1}>
            {member.academyName}
          </Text>
        </View>
        {TEACHER_NAV.filter((item) => !item.roles || item.roles.includes(member.role)).map((item) => {
          const isActive = active === item.name
          return (
            <Pressable
              key={item.name}
              accessibilityRole="link"
              accessibilityLabel={item.label}
              // 반 관리처럼 안쪽에 화면이 쌓이는 메뉴도 누르면 첫 화면(목록)으로 간다
              onPress={() => navigation.navigate(item.name, { screen: 'index' })}
              className={cn('h-12 flex-row items-center gap-3 rounded-xl px-3 active:bg-accent', isActive && 'bg-accent')}
            >
              <Icon as={item.icon} size={20} className={isActive ? 'text-accent-foreground' : 'text-muted-foreground'} />
              <Text className={cn('font-medium', isActive && 'text-accent-foreground')}>{item.label}</Text>
            </Pressable>
          )
        })}
      </DrawerContentScrollView>
      <View className="flex-row items-center gap-1 border-t border-border px-4 pb-6 pt-3">
        <Text className="flex-1 text-sm" numberOfLines={1}>
          {member.name} <Text className="text-sm text-muted-foreground">{member.role === 'owner' ? '원장' : '선생님'}</Text>
        </Text>
        <ThemeToggle />
        <Button variant="ghost" size="icon" onPress={signOut} accessibilityLabel="로그아웃">
          <Icon as={LogOut} size={20} />
        </Button>
      </View>
    </View>
  )
}
