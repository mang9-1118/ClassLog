import { router } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Text } from '@/components/ui/text'
import { useClasses, type ClassSummary } from '@/features/classes/queries'
import { mdw, todayKST, weekdayOf } from '@/lib/date'
import { useSession } from '@/stores/session'

type TodayClass = ClassSummary & { start: string; end: string }

// 선생님 대시보드: 오늘(한국 시간) 요일에 수업이 있는 반. 내 담당 반이 먼저, 각자 시간순
export default function TeacherDashboard() {
  const userId = useSession((s) => s.member?.userId)
  const classes = useClasses()
  const today = todayKST()
  const weekday = weekdayOf(today)

  const todays: TodayClass[] = (classes.data ?? [])
    .flatMap((c) => c.schedules.filter((s) => s.weekday === weekday).map((s) => ({ ...c, start: s.start, end: s.end })))
    .sort((a, b) => a.start.localeCompare(b.start))
  const mine = todays.filter((c) => c.teacherId === userId)
  const others = todays.filter((c) => c.teacherId !== userId)

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 p-4 md:p-8">
      <View className="flex-row items-baseline gap-2">
        <Text className="text-2xl font-bold">오늘 수업</Text>
        <Text className="text-muted-foreground">{mdw(today)}</Text>
      </View>

      {classes.isPending ? (
        <View className="gap-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </View>
      ) : todays.length === 0 ? (
        <EmptyState emoji="☕" title="오늘은 수업이 없어요. 푹 쉬세요!" />
      ) : (
        <>
          {mine.map((c) => (
            <LessonCard key={`${c.id}${c.start}`} lesson={c} />
          ))}
          {mine.length > 0 && others.length > 0 && (
            <View className="flex-row items-center gap-3 pt-2">
              <Text className="text-sm font-medium text-muted-foreground">다른 반</Text>
              <View className="h-px flex-1 bg-border" />
            </View>
          )}
          {others.map((c) => (
            <LessonCard key={`${c.id}${c.start}`} lesson={c} />
          ))}
        </>
      )}
    </ScrollView>
  )
}

function LessonCard({ lesson: c }: { lesson: TodayClass }) {
  return (
    <View className="flex-row items-center gap-4 rounded-xl bg-card p-5">
      <View className="flex-1 gap-1">
        <Text className="text-sm font-semibold text-primary">
          {c.start}~{c.end}
        </Text>
        <Text className="text-xl font-bold">{c.name}</Text>
        <Text className="text-sm text-muted-foreground">
          학생 {c.studentCount}명{c.teacherName ? ` · 담당 ${c.teacherName}` : ''}
        </Text>
      </View>
      <Button className="h-14 rounded-xl px-6" onPress={() => router.push(`/focus/${c.id}`)} accessibilityLabel={`${c.name} 수업 시작`}>
        <Text className="text-base">수업 시작</Text>
      </Button>
    </View>
  )
}
