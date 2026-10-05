import { Pressable, View } from 'react-native'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import { checkKey, useCompleteRest, useSetAbsent, useSetCheck, useSetGrade, type Grade, type HomeworkStatus, type Lesson } from './queries'

const STATUS: { value: HomeworkStatus; label: string; on: string }[] = [
  { value: 'done', label: '완료', on: 'border-streak bg-streak' },
  { value: 'partial', label: '미흡', on: 'border-amber-500 bg-amber-500' },
  { value: 'none', label: '안함', on: 'border-destructive bg-destructive' },
]
const GRADES: { value: Grade; label: string }[] = [
  { value: 'high', label: '상' },
  { value: 'mid', label: '중' },
  { value: 'low', label: '하' },
]

type Ctx = { classId: string; date: string; lesson: Lesson }

// 크게 누르기 쉬운 선택 버튼 묶음. 같은 버튼을 다시 누르면 해제된다
function Segmented<T extends string>({
  options,
  value,
  onChange,
  disabled,
  label,
}: {
  options: { value: T; label: string; on?: string }[]
  value: T | undefined
  onChange: (v: T | null) => void
  disabled?: boolean
  label: string
}) {
  return (
    <View className={cn('flex-row gap-1', disabled && 'opacity-30')} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const on = value === o.value
        return (
          <Pressable
            key={o.value}
            disabled={disabled}
            onPress={() => onChange(on ? null : o.value)}
            accessibilityRole="radio"
            aria-checked={on}
            accessibilityLabel={`${label} ${o.label}`}
            className={cn('h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-70', on && (o.on ?? 'border-primary bg-primary'))}
          >
            <Text className={cn('font-semibold text-muted-foreground', on && 'text-white')}>{o.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function StatusCell({ classId, date, lesson, assignmentId, studentId, studentName }: Ctx & { assignmentId: string; studentId: string; studentName: string }) {
  const set = useSetCheck(classId, date, assignmentId, studentId)
  return (
    <Segmented
      options={STATUS}
      value={lesson.checks[checkKey(assignmentId, studentId)]}
      onChange={(v) => set.mutate(v)}
      disabled={!!lesson.absent[studentId]}
      label={`${studentName} ${lesson.assignments.find((a) => a.id === assignmentId)?.title ?? ''}`}
    />
  )
}

export function GradeCell({ classId, date, lesson, studentId, studentName }: Ctx & { studentId: string; studentName: string }) {
  const set = useSetGrade(classId, date, studentId)
  return (
    <Segmented options={GRADES} value={lesson.grades[studentId]} onChange={(v) => set.mutate(v)} disabled={!!lesson.absent[studentId]} label={`${studentName} 성취도`} />
  )
}

export function AbsentCell({ classId, date, lesson, studentId, studentName }: Ctx & { studentId: string; studentName: string }) {
  const set = useSetAbsent(classId, date, studentId)
  const on = !!lesson.absent[studentId]
  return (
    <Pressable
      onPress={() => set.mutate(!on)}
      accessibilityRole="checkbox"
      aria-checked={on}
      accessibilityLabel={`${studentName} 결석`}
      className={cn('h-12 w-14 items-center justify-center rounded-xl border border-border bg-card active:opacity-70', on && 'border-foreground bg-foreground')}
    >
      <Text className={cn('font-semibold text-muted-foreground', on && 'text-background')}>결석</Text>
    </Pressable>
  )
}

// 숙제 열 머리글의 '나머지 완료'. 결석이 아니고 아직 비어 있는 칸만 채운다
export function CompleteRestButton({ classId, date, lesson, assignmentId }: Ctx & { assignmentId: string }) {
  const complete = useCompleteRest(classId, date, assignmentId)
  const empty = lesson.students.filter((s) => !lesson.absent[s.id] && !lesson.checks[checkKey(assignmentId, s.id)]).map((s) => s.id)
  return (
    <Button variant="outline" size="sm" className="h-9 rounded-lg" disabled={empty.length === 0} onPress={() => complete.mutate(empty)}>
      <Text className="text-xs">나머지 완료</Text>
    </Button>
  )
}
