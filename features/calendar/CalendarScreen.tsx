import { useColorScheme } from 'nativewind'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { Calendar } from 'react-native-calendars'
import '@/components/DatePickerDialog' // 달력 한국어 설정(LocaleConfig)
import { EmptyState } from '@/components/EmptyState'
import { Tappable } from '@/components/Tappable'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Text } from '@/components/ui/text'
import { useClasses } from '@/features/classes/queries'
import { mdw, todayKST, weekdayOf } from '@/lib/date'
import { THEME } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { EventDialog } from './EventDialog'
import { HOMEWORK_COLOR, kindOf, useMonth, type CalendarEvent } from './queries'

// 월간 캘린더. 날짜를 고르면 아래에 그날의 정규 수업·일정·숙제 마감. canEdit(원장·선생님)이면 일정 추가·수정
export function CalendarScreen({ canEdit }: { canEdit: boolean }) {
  const { colorScheme } = useColorScheme()
  const t = THEME[colorScheme ?? 'light']
  const [selected, setSelected] = useState(todayKST())
  const [month, setMonth] = useState(todayKST().slice(0, 7))
  const [editing, setEditing] = useState<CalendarEvent | 'new' | null>(null)
  // 달력·목록을 나란히 놓을지는 화면 폭이 아니라 실제로 쓸 수 있는 폭으로 정한다 (학생 화면은 폭이 제한됨)
  const [width, setWidth] = useState(0)
  const wide = width >= 760
  const data = useMonth(month)
  const classes = useClasses()

  const events = data.data?.events ?? []
  const homework = data.data?.homework ?? []

  // 날짜별 점: 일정 종류 색 + 숙제 마감(초록)
  const marked: Record<string, { dots: { key: string; color: string }[]; selected?: boolean; selectedColor?: string }> = {}
  const dot = (date: string, key: string, color: string) => {
    marked[date] ??= { dots: [] }
    if (!marked[date].dots.some((d) => d.key === key)) marked[date].dots.push({ key, color })
  }
  for (const e of events) dot(e.date, e.kind, kindOf(e.kind).color)
  for (const h of homework) dot(h.date, 'homework', HOMEWORK_COLOR)
  marked[selected] = { ...(marked[selected] ?? { dots: [] }), selected: true, selectedColor: t.primary }

  const weekday = weekdayOf(selected)
  const lessons = (classes.data ?? [])
    .flatMap((c) => c.schedules.filter((s) => s.weekday === weekday).map((s) => ({ id: c.id, name: c.name, start: s.start, end: s.end })))
    .sort((a, b) => a.start.localeCompare(b.start))
  const dayEvents = events.filter((e) => e.date === selected)
  const dayHomework = homework.filter((h) => h.date === selected)
  const empty = lessons.length + dayEvents.length + dayHomework.length === 0

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 p-4 md:p-8">
      <View className="h-11 flex-row items-center justify-between">
        <Text className="text-2xl font-bold">캘린더</Text>
        {canEdit && (
          <Button className="h-11 rounded-xl px-4" onPress={() => setEditing('new')}>
            <Text>일정 추가</Text>
          </Button>
        )}
      </View>

      <View className={cn('gap-4', wide && 'flex-row items-start')} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <View className={cn('rounded-xl bg-card p-2', wide && 'w-[380px]')}>
          <Calendar
            key={colorScheme}
            current={selected}
            markingType="multi-dot"
            markedDates={marked}
            monthFormat="yyyy년 M월"
            onDayPress={(d) => setSelected(d.dateString)}
            onMonthChange={(m) => setMonth(m.dateString.slice(0, 7))}
            theme={{
              calendarBackground: 'transparent',
              dayTextColor: t.foreground,
              monthTextColor: t.foreground,
              todayTextColor: t.primary,
              arrowColor: t.primary,
              textSectionTitleColor: t.mutedForeground,
              textDisabledColor: colorScheme === 'dark' ? '#475569' : '#CBD5E1',
            }}
          />
        </View>

        <View className={cn('gap-3', wide && 'flex-1')}>
          <Text className="text-lg font-semibold">{mdw(selected)}</Text>
          {data.isPending || classes.isPending ? (
            <Skeleton className="h-32 rounded-xl" />
          ) : empty ? (
            <EmptyState emoji="🌤️" title="이 날은 일정이 없어요" />
          ) : (
            <View className="rounded-xl bg-card px-5">
              {dayEvents.map((e, i) => (
                <Row key={e.id} first={i === 0} color={kindOf(e.kind).color} badge={kindOf(e.kind).label}>
                  <View className="flex-1 gap-0.5">
                    {canEdit ? (
                      <Tappable onPress={() => setEditing(e)} className="font-semibold" label={`${e.title} 일정`}>
                        {e.title}
                      </Tappable>
                    ) : (
                      <Text className="font-semibold">{e.title}</Text>
                    )}
                    <Text className="text-sm text-muted-foreground">
                      {[e.time, e.className ?? '학원 전체', e.memo].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                </Row>
              ))}
              {lessons.map((l, i) => (
                <Row key={`${l.id}${l.start}`} first={dayEvents.length === 0 && i === 0} color={t.primary} badge="수업">
                  <Text className="flex-1 font-medium">{l.name}</Text>
                  <Text className="text-sm text-muted-foreground">
                    {l.start}~{l.end}
                  </Text>
                </Row>
              ))}
              {dayHomework.map((h, i) => (
                <Row key={h.id} first={dayEvents.length + lessons.length === 0 && i === 0} color={HOMEWORK_COLOR} badge="숙제 마감">
                  <Text className="flex-1 font-medium">{h.title}</Text>
                  <Text className="text-sm text-muted-foreground">{h.className}</Text>
                </Row>
              ))}
            </View>
          )}
        </View>
      </View>

      {editing && (
        <EventDialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          date={selected}
          event={editing === 'new' ? undefined : editing}
        />
      )}
    </ScrollView>
  )
}

function Row({ first, color, badge, children }: { first: boolean; color: string; badge: string; children: React.ReactNode }) {
  return (
    <View className={cn('flex-row items-center gap-3 py-3', !first && 'border-t border-border')}>
      <View className="w-16">
        <Text style={{ color }} className="text-xs font-bold">
          {badge}
        </Text>
      </View>
      {children}
    </View>
  )
}
