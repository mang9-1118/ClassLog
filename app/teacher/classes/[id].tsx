import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { EditTextDialog } from '@/components/EditTextDialog'
import { DatePickerDialog } from '@/components/DatePickerDialog'
import { EmptyState } from '@/components/EmptyState'
import { Tappable } from '@/components/Tappable'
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
import { Skeleton } from '@/components/ui/skeleton'
import { Text } from '@/components/ui/text'
import { useAssignments, useClass, useDeleteClass, useUpdateAssignment, useUpdateClass, type Student } from '@/features/classes/queries'
import { codeList, scheduleText } from '@/features/classes/format'
import { ScheduleDialog } from '@/features/classes/ScheduleDialog'
import { mdw } from '@/lib/date'
import { cn } from '@/lib/utils'
import { useSession } from '@/stores/session'
import { AssignDialog, CodeDialog, CopyButton, TeacherDialog } from '@/features/classes/StudentDialogs'

type Open = null | 'name' | 'teacher' | 'schedule' | 'assign'

export default function ClassDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const cls = useClass(id)
  const update = useUpdateClass(id)
  const remove = useDeleteClass(id)
  const [open, setOpen] = useState<Open>(null)
  const [codeOf, setCodeOf] = useState<Student | null>(null)
  const [showLeft, setShowLeft] = useState(false)
  const isOwner = useSession((s) => s.member?.role === 'owner') // 반 삭제는 원장만 (DB 규칙도 같음)
  const close = (o: boolean) => !o && setOpen(null)

  if (cls.isPending) {
    return (
      <View className="flex-1 gap-4 bg-background p-4 md:p-8">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </View>
    )
  }
  if (!cls.data) return <EmptyState emoji="🔍" title="반을 찾을 수 없어요" />

  const c = cls.data
  const active = c.students.filter((s) => !s.leftAt)
  const left = c.students.filter((s) => s.leftAt)

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-6 p-4 md:p-8">
      <Stack.Screen options={{ title: c.name }} />

      <View className="gap-2 rounded-xl bg-card p-5">
        <View className="flex-row items-start justify-between gap-3">
          <Tappable onPress={() => setOpen('name')} className="text-2xl font-bold" label="반 이름">
            {c.name}
          </Tappable>
          <Button className="h-12 rounded-xl px-5" onPress={() => router.push(`/focus/${c.id}`)}>
            <Text>수업 시작</Text>
          </Button>
        </View>
        <Tappable onPress={() => setOpen('schedule')} className="text-muted-foreground" label="시간표">
          {scheduleText(c.schedules)}
        </Tappable>
        <Tappable onPress={() => setOpen('teacher')} className="text-muted-foreground" label="담당 선생님">
          {c.teacherName ? `담당 ${c.teacherName}` : '담당 선생님 없음'}
        </Tappable>
      </View>

      <View className="gap-3">
        <View className="flex-row flex-wrap items-center gap-2">
          <Text className="flex-1 text-lg font-semibold">학생 {active.length}명</Text>
          {active.length > 0 && <CopyButton text={codeList(active)} label="코드 목록 복사" />}
          <Button className="h-11 rounded-xl" onPress={() => setOpen('assign')}>
            <Text>학생 배정</Text>
          </Button>
        </View>

        {active.length === 0 ? (
          <EmptyState emoji="🙋" title="아직 학생이 없어요" />
        ) : (
          <View className="rounded-xl bg-card px-5">
            {active.map((s, i) => (
              <View key={s.id} className={`flex-row items-center justify-between py-3 ${i > 0 ? 'border-t border-border' : ''}`}>
                <Tappable onPress={() => router.push(`/teacher/classes/student/${s.id}`)} className="text-base font-medium" label={`${s.name} 기록`}>
                  {s.name}
                </Tappable>
                <Tappable onPress={() => setCodeOf(s)} className="font-mono tracking-widest text-muted-foreground" label={`${s.name} 코드`}>
                  {s.code ?? '-'}
                </Tappable>
              </View>
            ))}
          </View>
        )}

        {left.length > 0 && (
          <View className="gap-2">
            <Tappable onPress={() => setShowLeft(!showLeft)} className="text-sm text-muted-foreground">
              퇴원 {left.length}명 {showLeft ? '▴' : '▾'}
            </Tappable>
            {showLeft &&
              left.map((s) => (
                <Tappable key={s.id} onPress={() => router.push(`/teacher/classes/student/${s.id}`)} className="text-muted-foreground line-through">
                  {s.name}
                </Tappable>
              ))}
          </View>
        )}
      </View>

      <Homework classId={c.id} className={c.name} />

      {isOwner && (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" className="h-11 self-start rounded-xl">
            <Text className="text-destructive">반 삭제</Text>
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{c.name} · 반 삭제</AlertDialogTitle>
            <AlertDialogDescription>이 반의 시간표·숙제·기록이 모두 지워져요. 학생 계정은 남아요.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <Text>취소</Text>
            </AlertDialogCancel>
            <AlertDialogAction className="bg-destructive" onPress={() => remove.mutate(undefined, { onSuccess: () => router.back() })}>
              <Text>삭제</Text>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      )}

      <EditTextDialog
        open={open === 'name'}
        onOpenChange={close}
        title={`${c.name} · 이름 수정`}
        initial={c.name}
        onSave={(name) => update.mutateAsync({ name })}
      />
      <ScheduleDialog open={open === 'schedule'} onOpenChange={close} classId={c.id} className={c.name} schedules={c.schedules} />
      <TeacherDialog
        open={open === 'teacher'}
        onOpenChange={close}
        className={c.name}
        current={c.teacherId}
        onSelect={(teacher_id) => update.mutateAsync({ teacher_id })}
      />
      <AssignDialog open={open === 'assign'} onOpenChange={close} classId={c.id} className={c.name} enrolled={c.students.map((s) => s.id)} />
      {codeOf && <CodeDialog open onOpenChange={(o) => !o && setCodeOf(null)} student={codeOf} />}
    </ScrollView>
  )
}

// 이 반 숙제 (마감일 최신순). 제목·마감일을 눌러 수정 — 검사가 미뤄지면 마감일을 바꾼다
function Homework({ classId, className }: { classId: string; className: string }) {
  const assignments = useAssignments(classId)
  const update = useUpdateAssignment()
  const [editing, setEditing] = useState<{ id: string; title: string; due: string; field: 'title' | 'due' } | null>(null)
  if (!assignments.data?.length) return null
  return (
    <View className="gap-3">
      <Text className="text-lg font-semibold">숙제</Text>
      <View className="rounded-xl bg-card px-5">
        {assignments.data.map((a, i) => (
          <View key={a.id} className={cn('flex-row items-center justify-between gap-3 py-3', i > 0 && 'border-t border-border')}>
            <View className="flex-1 gap-0.5">
              <Tappable onPress={() => setEditing({ id: a.id, title: a.title, due: a.due_date, field: 'title' })} className="font-medium" label={`${a.title} 제목`}>
                {a.title}
              </Tappable>
              {a.memo ? <Text className="text-sm text-muted-foreground">{a.memo}</Text> : null}
            </View>
            <Tappable onPress={() => setEditing({ id: a.id, title: a.title, due: a.due_date, field: 'due' })} className="text-muted-foreground" label={`${a.title} 마감일`}>
              {mdw(a.due_date)}
            </Tappable>
          </View>
        ))}
      </View>
      <EditTextDialog
        open={editing?.field === 'title'}
        onOpenChange={(o) => !o && setEditing(null)}
        title={`${className} · 숙제 제목 수정`}
        initial={editing?.title ?? ''}
        maxLength={100}
        onSave={(title) => update.mutateAsync({ id: editing!.id, title })}
      />
      <DatePickerDialog
        open={editing?.field === 'due'}
        onOpenChange={(o) => !o && setEditing(null)}
        title={`${editing?.title ?? ''} · 마감일`}
        value={editing?.due ?? ''}
        onSelect={(due_date) => update.mutate({ id: editing!.id, due_date })}
      />
    </View>
  )
}
