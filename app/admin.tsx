import { LogOut } from 'lucide-react-native'
import { RefreshControl, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/EmptyState'
import { useGuard } from '@/components/Guard'
import { ThemeToggle } from '@/components/ThemeToggle'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Skeleton } from '@/components/ui/skeleton'
import { Text } from '@/components/ui/text'
import { useAcademies, useApprove, useReject, type AcademyRow } from '@/features/admin/queries'
import { signOut } from '@/features/auth/queries'
import { useSession } from '@/stores/session'

// 개발자 대시보드: 학원 개설 신청 승인·반려
export default function AdminScreen() {
  const academies = useAcademies(useSession((s) => s.isAdmin))
  const redirect = useGuard('/admin')
  if (redirect) return redirect

  const pending = academies.data?.filter((a) => a.status === 'pending') ?? []
  const approved = academies.data?.filter((a) => a.status === 'approved') ?? []

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center gap-1 px-4 py-2">
        <Text className="flex-1 text-xl font-bold">개발자 대시보드</Text>
        <ThemeToggle />
        <Button variant="ghost" size="icon" onPress={signOut} accessibilityLabel="로그아웃">
          <Icon as={LogOut} size={20} />
        </Button>
      </View>
      <ScrollView
        contentContainerClassName="gap-6 p-4"
        refreshControl={<RefreshControl refreshing={academies.isRefetching} onRefresh={() => { academies.refetch(); }} />}
      >
        <View className="gap-3">
          <Text className="text-lg font-semibold">승인 대기 {pending.length}</Text>
          {academies.isPending ? (
            <Skeleton className="h-36 rounded-xl" />
          ) : pending.length === 0 ? (
            <EmptyState emoji="📭" title="새 신청이 없어요" />
          ) : (
            pending.map((a) => <RequestCard key={a.id} academy={a} />)
          )}
        </View>
        <View className="gap-3">
          <Text className="text-lg font-semibold">운영 중 {approved.length}</Text>
          {approved.map((a) => (
            <View key={a.id} className="flex-row items-center justify-between rounded-xl bg-card px-4 py-3">
              <Text className="font-medium">{a.name}</Text>
              <Text className="text-sm text-muted-foreground">{a.ownerName}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const date = (iso: string) => new Date(iso).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })

function RequestCard({ academy: a }: { academy: AcademyRow }) {
  const approve = useApprove()
  const reject = useReject()
  const busy = approve.isPending || reject.isPending
  return (
    <View className="gap-3 rounded-xl bg-card p-4">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-lg font-bold">{a.name}</Text>
        <Text className="text-sm text-muted-foreground">{date(a.createdAt)} 신청</Text>
      </View>
      <View className="gap-1">
        <Text>원장 {a.ownerName}</Text>
        <Text selectable>연락처 {a.contact}</Text>
        <Text selectable>주소 {a.address}</Text>
      </View>
      <View className="flex-row gap-2">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="h-11 flex-1 rounded-xl" disabled={busy}>
              <Text>반려</Text>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{a.name} · 개설 신청 반려</AlertDialogTitle>
              <AlertDialogDescription>신청이 삭제되고, 원장은 다시 신청 화면으로 돌아가요.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>
                <Text>취소</Text>
              </AlertDialogCancel>
              <AlertDialogAction className="bg-destructive" onPress={() => reject.mutate(a.id)}>
                <Text>반려</Text>
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Button className="h-11 flex-1 rounded-xl" disabled={busy} onPress={() => approve.mutate(a.id)}>
          <Text>승인</Text>
        </Button>
      </View>
    </View>
  )
}
