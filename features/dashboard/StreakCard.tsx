import { View } from 'react-native'
import { Text } from '@/components/ui/text'
import { addDays, todayKST, weekdayOf } from '@/lib/date'
import { dayResults, streak, type HomeworkResult } from '@/lib/streak'
import { cn } from '@/lib/utils'
import { GRASS_WEEKS } from './queries'

// 🔥 N회 연속 + 최근 12주 잔디. 칸 하나 = 하루, 세로 7칸 = 일~토
export function StreakCard({ results }: { results: HomeworkResult[] }) {
  const today = todayKST()
  const past = results.filter((r) => r.date <= today)
  const count = streak(past)
  const days = dayResults(past)
  const start = addDays(today, -weekdayOf(today) - 7 * (GRASS_WEEKS - 1)) // 12주 전 일요일
  const weeks = Array.from({ length: GRASS_WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)))

  return (
    <View className="gap-4 rounded-xl bg-card p-5">
      <View className="flex-row items-end justify-between">
        <View>
          <Text className={cn('text-4xl font-extrabold', count > 0 ? 'text-streak' : 'text-muted-foreground')}>🔥 {count}회 연속</Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            {count > 0 ? '숙제를 빠짐없이 해내고 있어요!' : '다음 숙제부터 다시 시작해요!'}
          </Text>
        </View>
      </View>
      <View className="flex-row gap-1 self-center" accessibilityLabel="최근 12주 숙제 잔디">
        {weeks.map((week) => (
          <View key={week[0]} className="gap-1">
            {week.map((date) => {
              const day = days.get(date)
              return (
                <View
                  key={date}
                  className={cn(
                    'size-4 rounded-[4px] sm:size-5',
                    date > today
                      ? 'bg-transparent'
                      : !day
                        ? 'bg-muted'
                        : day.result === 'broken'
                          ? 'bg-foreground/15'
                          : day.done >= 2
                            ? 'bg-streak'
                            : 'bg-streak/60',
                  )}
                />
              )
            })}
          </View>
        ))}
      </View>
      <View className="flex-row items-center justify-end gap-1.5">
        <View className="size-3 rounded-[3px] bg-streak/60" />
        <View className="size-3 rounded-[3px] bg-streak" />
        <Text className="text-xs text-muted-foreground">숙제를 모두 해낸 날</Text>
      </View>
    </View>
  )
}
