import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { ErrorText } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'
import { WEEKDAYS } from '@/lib/date'
import { cn } from '@/lib/utils'
import { useSaveSchedule, type Schedule } from './queries'

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
// '1900' → '19:00'. 숫자만 쳐도 되게
const normalize = (t: string) => {
  const digits = t.replace(/\D/g, '').slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  classId: string
  className: string
  schedules: Schedule[]
}

// 요일을 누르면 켜지고, 켠 요일마다 시작·끝 시간을 정한다 (PLAN: 요일마다 시간 따로)
export function ScheduleDialog({ open, onOpenChange, className, ...rest }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-md">
        <DialogHeader>
          <DialogTitle>{className} · 시간표 수정</DialogTitle>
        </DialogHeader>
        <ScheduleForm close={() => onOpenChange(false)} {...rest} />
      </DialogContent>
    </Dialog>
  )
}

// 다이얼로그가 열릴 때마다 새로 만들어져 draft가 현재 시간표로 시작한다
function ScheduleForm({ classId, schedules, close }: Pick<Props, 'classId' | 'schedules'> & { close: () => void }) {
  const save = useSaveSchedule(classId)
  const [draft, setDraft] = useState<Schedule[]>(schedules)

  const last = draft[draft.length - 1]
  const toggle = (weekday: number) =>
    setDraft((d) =>
      d.some((s) => s.weekday === weekday)
        ? d.filter((s) => s.weekday !== weekday)
        : [...d, { weekday, start: last?.start ?? '', end: last?.end ?? '' }].sort((a, b) => a.weekday - b.weekday),
    )
  const update = (weekday: number, key: 'start' | 'end', value: string) =>
    setDraft((d) => d.map((s) => (s.weekday === weekday ? { ...s, [key]: normalize(value) } : s)))
  const valid = draft.every((s) => TIME.test(s.start) && TIME.test(s.end) && s.end > s.start)
  // 첫 요일의 시간을 나머지 요일에 똑같이
  const first = draft[0]
  const firstValid = !!first && TIME.test(first.start) && TIME.test(first.end) && first.end > first.start
  const applyFirst = () => setDraft((d) => d.map((s) => ({ ...s, start: first.start, end: first.end })))

  return (
    <>
      <View className="flex-row justify-between gap-1">
        {WEEKDAYS.map((label, weekday) => {
          const on = draft.some((s) => s.weekday === weekday)
          return (
            <Pressable
              key={weekday}
              onPress={() => toggle(weekday)}
              accessibilityRole="checkbox"
              aria-checked={on}
              accessibilityLabel={`${label}요일`}
              className={cn('h-11 flex-1 items-center justify-center rounded-xl border border-border', on && 'border-primary bg-primary')}
            >
              <Text className={cn('font-semibold', on && 'text-primary-foreground')}>{label}</Text>
            </Pressable>
          )
        })}
      </View>
      <View className="gap-2">
        {draft.map((s) => (
          <View key={s.weekday} className="flex-row items-center gap-2">
            <Text className="w-8 font-semibold">{WEEKDAYS[s.weekday]}</Text>
            <Input
              value={s.start}
              onChangeText={(v) => update(s.weekday, 'start', v)}
              placeholder="19:00"
              keyboardType="number-pad"
              maxLength={5}
              accessibilityLabel={`${WEEKDAYS[s.weekday]} 시작`}
              className="h-11 flex-1 rounded-xl text-center"
            />
            <Text className="text-muted-foreground">~</Text>
            <Input
              value={s.end}
              onChangeText={(v) => update(s.weekday, 'end', v)}
              placeholder="21:00"
              keyboardType="number-pad"
              maxLength={5}
              accessibilityLabel={`${WEEKDAYS[s.weekday]} 끝`}
              className="h-11 flex-1 rounded-xl text-center"
            />
          </View>
        ))}
      </View>
      {draft.length >= 2 && (
        <Button variant="outline" className="h-11 rounded-xl" disabled={!firstValid} onPress={applyFirst}>
          <Text>{WEEKDAYS[first.weekday]} 시간을 모든 요일에</Text>
        </Button>
      )}
      <ErrorText error={save.error} />
      <DialogFooter>
        <Button className="h-11 rounded-xl" disabled={save.isPending || !valid} onPress={() => save.mutate(draft, { onSuccess: close })}>
          <Text>저장</Text>
        </Button>
      </DialogFooter>
    </>
  )
}
