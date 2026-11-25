import { RefreshControl, ScrollView, View } from 'react-native'
import { EmptyState } from '@/components/EmptyState'
import { Skeleton } from '@/components/ui/skeleton'
import { Text } from '@/components/ui/text'
import { useStudentHome, type StudentHomework } from '@/features/dashboard/queries'
import { StreakCard } from '@/features/dashboard/StreakCard'
import { addDays, mdw, todayKST } from '@/lib/date'
import { cn } from '@/lib/utils'

const BADGE = {
  done: { label: '완료', className: 'bg-streak/15 text-streak' },
  partial: { label: '미흡', className: 'bg-amber-500/15 text-amber-600' },
  none: { label: '안함', className: 'bg-destructive/15 text-destructive' },
  absent: { label: '결석', className: 'bg-muted text-muted-foreground' },
  pending: { label: '검사 전', className: 'bg-muted text-muted-foreground' },
} as const

const badgeOf = (h: StudentHomework) => (h.absent ? BADGE.absent : h.status ? BADGE[h.status] : BADGE.pending)

const dday = (date: string, today: string) => {
  if (date === today) return '오늘'
  if (date === addDays(today, 1)) return '내일'
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000)
  return `D-${days}`
}

// 학생 홈: Streak·잔디, 다가오는 숙제, 최근 결과 (성취도는 보이지 않는다 — DB에서 아예 안 받음)
export default function StudentHome() {
  const home = useStudentHome()
  const today = todayKST()
  const all = home.data ?? []
  const upcoming = all.filter((h) => h.date >= today)
  const recent = all.filter((h) => h.date < today && h.date >= addDays(today, -14)).reverse()

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="w-full max-w-[720px] self-center gap-5 p-4"
      refreshControl={<RefreshControl refreshing={home.isRefetching} onRefresh={() => { home.refetch(); }} />}
    >
      {home.isPending ? (
        <>
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </>
      ) : (
        <>
          <StreakCard results={all} />

          <View className="gap-3">
            <Text className="text-lg font-bold">오늘 할 숙제</Text>
            {upcoming.length === 0 ? (
              <EmptyState emoji="🎉" title="오늘은 등록된 숙제가 없어요! 푹 쉬세요" />
            ) : (
              <View className="rounded-xl bg-card px-4">
                {upcoming.map((h, i) => (
                  <View key={h.id} className={cn('flex-row items-center gap-3 py-3', i > 0 && 'border-t border-border')}>
                    <Text className={cn('w-12 text-center text-sm font-bold', h.date === today ? 'text-primary' : 'text-muted-foreground')}>{dday(h.date, today)}</Text>
                    <View className="flex-1 gap-0.5">
                      <Text className="font-semibold">{h.title}</Text>
                      <Text className="text-sm text-muted-foreground">
                        {[h.className, mdw(h.date), h.memo].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                    {h.status && <Badge h={h} />}
                  </View>
                ))}
              </View>
            )}
          </View>

          {recent.length > 0 && (
            <View className="gap-3">
              <Text className="text-lg font-bold">최근 숙제</Text>
              <View className="rounded-xl bg-card px-4">
                {recent.map((h, i) => (
                  <View key={h.id} className={cn('flex-row items-center gap-3 py-3', i > 0 && 'border-t border-border')}>
                    <View className="flex-1 gap-0.5">
                      <Text className="font-medium">{h.title}</Text>
                      <Text className="text-sm text-muted-foreground">
                        {h.className} · {mdw(h.date)}
                      </Text>
                    </View>
                    <Badge h={h} />
                  </View>
                ))}
              </View>
            </View>
          )}
        </>
      )}
    </ScrollView>
  )
}

function Badge({ h }: { h: StudentHomework }) {
  const b = badgeOf(h)
  return <Text className={cn('rounded-md px-2 py-1 text-sm font-semibold', b.className)}>{b.label}</Text>
}
