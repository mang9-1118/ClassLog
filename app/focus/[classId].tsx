import { router, useLocalSearchParams } from 'expo-router'
import { X } from 'lucide-react-native'
import { onlineManager } from '@tanstack/react-query'
import { useState, useSyncExternalStore } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { DatePickerDialog } from '@/components/DatePickerDialog'
import { EditTextDialog } from '@/components/EditTextDialog'
import { EmptyState } from '@/components/EmptyState'
import { ErrorText } from '@/components/Field'
import { useGuard } from '@/components/Guard'
import { Tappable } from '@/components/Tappable'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Text } from '@/components/ui/text'
import { AbsentCell, CompleteRestButton, GradeCell, StatusCell } from '@/features/focus/Cells'
import { useAddAssignment, useFocusErrors, useLesson, usePendingRecords, type Lesson } from '@/features/focus/queries'
import { addDays, md, mdw, nextLessonDate, todayKST } from '@/lib/date'

const TABLET_WIDTH = 768

// 집중 모드: (반, 날짜) 수업 하나의 결석·숙제 상태·성취도를 1-Tap으로 기록한다
export default function FocusScreen() {
  const { classId, date: dateParam } = useLocalSearchParams<{ classId: string; date?: string }>()
  const date = dateParam ?? todayKST()
  const lesson = useLesson(classId, date)
  const { width } = useWindowDimensions()
  const [picking, setPicking] = useState(false)
  const [addingToday, setAddingToday] = useState(false)
  const addAssignment = useAddAssignment(classId)
  const redirect = useGuard('/teacher')
  if (redirect) return redirect

  const l = lesson.data
  const ctx = l && { classId, date, lesson: l }
  const close = () => (router.canGoBack() ? router.back() : router.replace('/teacher'))

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center gap-2 border-b border-border px-2 py-2">
        <Button variant="ghost" size="icon" onPress={close} accessibilityLabel="집중 모드 닫기">
          <Icon as={X} size={22} />
        </Button>
        <View className="flex-1 flex-row items-center">
          <Tappable onPress={() => setPicking(true)} className="text-xl font-bold" label="수업 날짜">
            {md(date)}
          </Tappable>
          <Text className="mx-2 text-xl font-bold">·</Text>
          <Text className="flex-1 text-xl font-bold" numberOfLines={1}>
            {l?.className ?? ''} 수업
          </Text>
        </View>
        <SyncStatus />
      </View>
      <ErrorBanner />

      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="gap-5 p-4 pb-16 md:p-6" keyboardShouldPersistTaps="handled">
          {!l || !ctx ? (
            <View className="gap-3">
              <Skeleton className="h-12 rounded-xl" />
              <Skeleton className="h-64 rounded-xl" />
            </View>
          ) : (
            <>
              <View className="flex-row flex-wrap items-center gap-2">
                <Text className="text-sm text-muted-foreground">검사할 숙제</Text>
                {l.assignments.length === 0 && <Text className="text-sm text-muted-foreground">· 없음</Text>}
                {l.assignments.map((a) => (
                  <Text key={a.id} className="rounded-lg bg-accent px-2 py-1 text-sm font-medium text-accent-foreground">
                    {a.title}
                  </Text>
                ))}
                <Button variant="outline" size="sm" className="h-9 rounded-lg" onPress={() => setAddingToday(true)}>
                  <Text className="text-xs">숙제 추가</Text>
                </Button>
              </View>

              {l.students.length === 0 ? (
                <EmptyState emoji="🙋" title="이 반에 학생이 없어요" />
              ) : width >= TABLET_WIDTH ? (
                <Table {...ctx} />
              ) : (
                <Cards {...ctx} />
              )}

              <NextHomework key={date} classId={classId} date={date} lesson={l} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <DatePickerDialog
        open={picking}
        onOpenChange={setPicking}
        title={`${l?.className ?? ''} · 수업 날짜`}
        value={date}
        maxDate={todayKST()}
        onSelect={(d) => router.setParams({ date: d })}
      />
      <EditTextDialog
        open={addingToday}
        onOpenChange={setAddingToday}
        title={`${md(date)} · 검사할 숙제 추가`}
        initial=""
        maxLength={100}
        onSave={(title) => addAssignment.mutateAsync({ title, dueDate: date })}
      />
    </SafeAreaView>
  )
}

type Ctx = { classId: string; date: string; lesson: Lesson }

// 태블릿: 행 = 학생, 열 = 결석 | 숙제별 상태 | 성취도
function Table(ctx: Ctx) {
  const { lesson } = ctx
  return (
    <ScrollView horizontal contentContainerClassName="grow">
      <View className="grow rounded-xl bg-card px-4 py-2">
        <View className="flex-row items-end gap-4 border-b border-border pb-3 pt-2">
          <Text className="w-24 text-sm text-muted-foreground">이름</Text>
          <Text className="w-14 text-sm text-muted-foreground">결석</Text>
          {lesson.assignments.map((a) => (
            <View key={a.id} className="w-[156px] gap-1">
              <Text className="text-sm font-semibold" numberOfLines={1}>
                {a.title}
              </Text>
              <CompleteRestButton {...ctx} assignmentId={a.id} />
            </View>
          ))}
          <Text className="w-[156px] text-sm text-muted-foreground">성취도</Text>
        </View>
        {lesson.students.map((s) => (
          <View key={s.id} className="flex-row items-center gap-4 border-b border-border py-2 last:border-b-0">
            <Text className="w-24 font-semibold" numberOfLines={1}>
              {s.name}
            </Text>
            <AbsentCell {...ctx} studentId={s.id} studentName={s.name} />
            {lesson.assignments.map((a) => (
              <View key={a.id} className="w-[156px]">
                <StatusCell {...ctx} assignmentId={a.id} studentId={s.id} studentName={s.name} />
              </View>
            ))}
            <GradeCell {...ctx} studentId={s.id} studentName={s.name} />
          </View>
        ))}
      </View>
    </ScrollView>
  )
}

// 폰: 학생마다 카드
function Cards(ctx: Ctx) {
  const { lesson } = ctx
  return (
    <View className="gap-3">
      {lesson.assignments.length > 0 && (
        <View className="gap-2 rounded-xl bg-card p-4">
          {lesson.assignments.map((a) => (
            <View key={a.id} className="flex-row items-center justify-between gap-2">
              <Text className="flex-1 font-semibold" numberOfLines={1}>
                {a.title}
              </Text>
              <CompleteRestButton {...ctx} assignmentId={a.id} />
            </View>
          ))}
        </View>
      )}
      {lesson.students.map((s) => (
        <View key={s.id} className="gap-3 rounded-xl bg-card p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-bold">{s.name}</Text>
            <AbsentCell {...ctx} studentId={s.id} studentName={s.name} />
          </View>
          {lesson.assignments.map((a) => (
            <View key={a.id} className="flex-row items-center justify-between gap-2">
              <Text className="flex-1 text-sm text-muted-foreground" numberOfLines={1}>
                {a.title}
              </Text>
              <StatusCell {...ctx} assignmentId={a.id} studentId={s.id} studentName={s.name} />
            </View>
          ))}
          <View className="flex-row items-center justify-between gap-2">
            <Text className="flex-1 text-sm text-muted-foreground">성취도</Text>
            <GradeCell {...ctx} studentId={s.id} studentName={s.name} />
          </View>
        </View>
      ))}
    </View>
  )
}

// 다음 숙제 내기. 마감일 기본값은 이 반의 다음 수업일
function NextHomework({ classId, date, lesson }: { classId: string; date: string; lesson: Lesson }) {
  const add = useAddAssignment(classId)
  const [title, setTitle] = useState('')
  const [memo, setMemo] = useState('')
  const [due, setDue] = useState(() => nextLessonDate(date, lesson.schedules.map((s) => s.weekday)))
  const [picking, setPicking] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  const submit = () =>
    add.mutate(
      { title, memo, dueDate: due },
      {
        onSuccess: () => {
          setDone(`${mdw(due)} 마감 · ${title.trim()}`)
          setTitle('')
          setMemo('')
        },
      },
    )

  return (
    <View className="gap-3 rounded-xl bg-card p-4">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-lg font-semibold">다음 숙제</Text>
        <Tappable onPress={() => setPicking(true)} className="text-primary" label="숙제 마감일">
          {mdw(due)} 마감
        </Tappable>
      </View>
      <Input value={title} onChangeText={setTitle} placeholder="교재 p.30~40" accessibilityLabel="다음 숙제 제목" maxLength={100} className="h-12 rounded-xl" />
      <Input value={memo} onChangeText={setMemo} placeholder="메모 (선택)" accessibilityLabel="다음 숙제 메모" className="h-12 rounded-xl" />
      <ErrorText error={add.error} />
      {done && <Text className="text-sm text-streak">✓ {done}</Text>}
      <Button className="h-12 rounded-xl" disabled={add.isPending || !title.trim()} onPress={submit}>
        <Text>숙제 내기</Text>
      </Button>
      <DatePickerDialog
        open={picking}
        onOpenChange={setPicking}
        title={`${lesson.className} · 숙제 마감일`}
        value={due}
        minDate={addDays(date, 1)}
        onSelect={setDue}
      />
    </View>
  )
}

// 저장 대기 중인 기록 수와 오프라인 여부. 화면은 이미 바뀌었고 뒤에서 저장 중임을 알린다
function SyncStatus() {
  const pending = usePendingRecords()
  const online = useSyncExternalStore(onlineManager.subscribe.bind(onlineManager), () => onlineManager.isOnline())
  if (!online) return <Text className="px-2 text-sm font-medium text-amber-600">오프라인 · 기록 {pending}개 대기</Text>
  if (pending > 0) return <Text className="px-2 text-sm text-muted-foreground">저장 중…</Text>
  return null
}

function ErrorBanner() {
  const { count, clear } = useFocusErrors()
  if (count === 0) return null
  return (
    <View className="flex-row items-center justify-between gap-2 bg-destructive/10 px-4 py-2">
      <Text className="flex-1 text-sm text-destructive">저장하지 못한 기록 {count}개를 되돌렸어요. 다시 눌러 주세요.</Text>
      <Button variant="ghost" size="sm" onPress={clear}>
        <Text className="text-sm">닫기</Text>
      </Button>
    </View>
  )
}
