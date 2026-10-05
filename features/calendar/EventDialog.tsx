import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { DatePickerDialog } from '@/components/DatePickerDialog'
import { ErrorText, Field } from '@/components/Field'
import { Tappable } from '@/components/Tappable'
import { Chip, TargetPicker } from '@/components/TargetPicker'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Text } from '@/components/ui/text'
import { mdw } from '@/lib/date'
import { KINDS, useDeleteEvent, useSaveEvent, type CalendarEvent, type EventKind } from './queries'

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const normalizeTime = (t: string) => {
  const d = t.replace(/\D/g, '').slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d
}

type Props = { open: boolean; onOpenChange: (open: boolean) => void; date: string; event?: CalendarEvent }

// 일정 추가(event 없음) / 수정·삭제(event 있음). 휴강·보강도 일정으로 등록한다 (PLAN 결정)
export function EventDialog({ open, onOpenChange, date, event }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-md">
        <DialogHeader>
          <DialogTitle>{event ? `${event.title} · 일정 수정` : `${mdw(date)} · 일정 추가`}</DialogTitle>
        </DialogHeader>
        <EventForm date={date} event={event} close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function EventForm({ date, event, close }: { date: string; event?: CalendarEvent; close: () => void }) {
  const save = useSaveEvent()
  const remove = useDeleteEvent()
  const [title, setTitle] = useState(event?.title ?? '')
  const [kind, setKind] = useState<EventKind>(event?.kind ?? 'exam')
  const [classId, setClassId] = useState<string | null>(event?.classId ?? null)
  const [day, setDay] = useState(event?.date ?? date)
  const [time, setTime] = useState(event?.time ?? '')
  const [memo, setMemo] = useState(event?.memo ?? '')
  const [picking, setPicking] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const validTime = time === '' || TIME.test(time)

  const submit = () =>
    save.mutate({ id: event?.id, title, kind, date: day, time: time || null, memo, classId }, { onSuccess: close })

  return (
    <>
      <ScrollView className="max-h-[70vh]" keyboardShouldPersistTaps="handled" contentContainerClassName="gap-4">
        <Field id="event-title" label="제목" value={title} onChangeText={setTitle} maxLength={100} autoFocus={!event} placeholder="단원평가" />
        <View className="gap-2">
          <Label>종류</Label>
          <View className="flex-row flex-wrap gap-2">
            {KINDS.map((k) => (
              <Chip key={k.value} label={k.label} on={kind === k.value} color={k.color} onPress={() => setKind(k.value)} />
            ))}
          </View>
        </View>
        <TargetPicker value={classId} onChange={setClassId} />
        <View className="flex-row gap-4">
          <View className="gap-2">
            <Label>날짜</Label>
            <View className="h-12 justify-center rounded-xl border border-input px-4">
              <Tappable onPress={() => setPicking(true)} className="text-base font-semibold" label="일정 날짜">
                {mdw(day)}
              </Tappable>
            </View>
          </View>
          <View className="flex-1">
            <Field id="event-time" label="시간" value={time} onChangeText={(t) => setTime(normalizeTime(t))} keyboardType="number-pad" maxLength={5} placeholder="19:00" />
          </View>
        </View>
        <Field id="event-memo" label="메모" value={memo} onChangeText={setMemo} maxLength={300} />
        {!validTime && <Text className="text-sm text-destructive">시간은 19:00처럼 적어 주세요</Text>}
        <ErrorText error={save.error ?? remove.error} />
      </ScrollView>
      <DialogFooter className="flex-row gap-2">
        {event &&
          (confirmDelete ? (
            <Button variant="destructive" className="h-11 rounded-xl" disabled={remove.isPending} onPress={() => remove.mutate(event.id, { onSuccess: close })}>
              <Text>삭제하기</Text>
            </Button>
          ) : (
            <Button variant="ghost" className="h-11 rounded-xl" onPress={() => setConfirmDelete(true)}>
              <Text className="text-destructive">삭제</Text>
            </Button>
          ))}
        <Button className="h-11 flex-1 rounded-xl" disabled={save.isPending || !title.trim() || !validTime} onPress={submit}>
          <Text>저장</Text>
        </Button>
      </DialogFooter>
      <DatePickerDialog open={picking} onOpenChange={setPicking} title={`${title || '일정'} · 날짜`} value={day} onSelect={setDay} />
    </>
  )
}
