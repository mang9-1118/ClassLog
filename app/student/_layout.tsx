import { Tabs } from 'expo-router'
import { LogOut } from 'lucide-react-native'
import { useColorScheme } from 'nativewind'
import { View } from 'react-native'
import { useGuard } from '@/components/Guard'
import { STUDENT_NAV } from '@/components/nav'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { signOut } from '@/features/auth/queries'
import { THEME } from '@/lib/theme'
import { useSession } from '@/stores/session'

// 학생(P1: 학부모): 폰 우선. 상단에 이름·학원, 하단 고정 탭바
export default function StudentLayout() {
  const { colorScheme } = useColorScheme()
  const member = useSession((s) => s.member)
  const redirect = useGuard('/student')
  if (redirect) return redirect

  const theme = THEME[colorScheme ?? 'light']
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerShadowVisible: false,
        headerTitle: () => (
          <Text>
            <Text className="font-semibold">{member?.name}</Text>
            <Text className="text-sm text-muted-foreground">  {member?.academyName}</Text>
          </Text>
        ),
        headerTitleAlign: 'left',
        headerRight: () => (
          <View className="flex-row pr-2">
            <ThemeToggle />
            <Button variant="ghost" size="icon" onPress={signOut} accessibilityLabel="로그아웃">
              <Icon as={LogOut} size={20} />
            </Button>
          </View>
        ),
        // 태블릿에서도 폰처럼 읽히게 내용 폭을 제한하고 가운데에 둔다 (탭바는 전체 폭)
        sceneStyle: { width: '100%', maxWidth: 720, alignSelf: 'center', backgroundColor: theme.background },
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.mutedForeground,
        tabBarStyle: { backgroundColor: theme.card, borderTopColor: theme.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      {STUDENT_NAV.map((item) => (
        <Tabs.Screen
          key={item.name}
          name={item.name}
          options={{ title: item.label, tabBarIcon: ({ color }) => <item.icon color={color} size={24} /> }}
        />
      ))}
    </Tabs>
  )
}
