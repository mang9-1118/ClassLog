import { Stack } from 'expo-router'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { EditTextDialog } from '@/components/EditTextDialog'
import { EmptyState } from '@/components/EmptyState'
import { ErrorText } from '@/components/Field'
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
import { useRenameMember, useStudent, useStudentAction, useStudentHistory } from '@/features/classes/queries'
import { CodeDialog } from '@/features/classes/StudentDialogs'
import { md } from '@/lib/date'
import { parseAge, parseSubjects, useUpdateProfile } from './queries'
import { cn } from '@/lib/utils'

const STATUS = { done: '완료', partial: '미흡', none: '안함' } as const
const GRADE = { high: '상', mid: '중', low: '하' } as const
const STATUS_COLOR = { done: 'bg-streak/15 text-streak', partial: 'bg-amber-500/15 text-amber-600', none: 'bg-destructive/15 text-destructive' } as const

type Editing = null | 'name' | 'age' | 'school' | 'subjects'

// 학생 상세: 이름·코드·나이·학교·과목(값을 눌러 수정), 소속 반, 날짜별 기록, 퇴원/복귀.
// 반 관리(선생님)와 학생 관리(원장) 양쪽 화면에서 쓴다
export function StudentDetail({ id }: { id: string }) {
  const student = useStudent(id)
  const updateProfile = useUpdateProfile(id)
  const history = useStudentHistory(id)
  const rename = useRenameMember()
  const retire = useStudentAction('retire')
  const restore = useStudentAction('restore')
  const [editing, setEditing] = useState<Editing>(null)
  const close = (open: boolean) => !open && setEditing(null)
  const [showCode, setShowCode] = useState(false)

  if (student.isPending) {
    return (
      <View className="flex-1 gap-4 bg-background p-4 md:p-8">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </View>
    )
  }
  if (!student.data) return <EmptyState emoji="🔍" title="학생을 찾을 수 없어요" />
  const s = student.data

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-6 p-4 md:p-8">
      <Stack.Screen options={{ title: s.name }} />

      <View className="gap-2 rounded-xl bg-card p-5">
        <View className="flex-row items-center gap-3">
          <Tappable onPress={() => setEditing('name')} className="text-2xl font-bold" label="학생 이름">
            {s.name}
          </Tappable>
          {s.leftAt && <Text className="rounded-md bg-muted px-2 py-0.5 text-sm text-muted-foreground">퇴원</Text>}
        </View>
        {!s.leftAt && (
          <Tappable onPress={() => setShowCode(true)} className="font-mono tracking-widest text-muted-foreground" label="로그인 코드">
            {s.code ?? '-'}
          </Tappable>
        )}
        <Text className="text-muted-foreground">{s.classes.map((c) => c.name).join(' · ') || '배정된 반 없음'}</Text>
      </View>

      <View className="gap-3 rounded-xl bg-card p-5">
        <ProfileRow label="나이" value={s.age != null ? `${s.age}세` : null} onPress={() => setEditing('age')} />
        <ProfileRow label="학교" value={s.school} onPress={() => setEditing('school')} />
        <ProfileRow label="과목" value={s.subjects.length ? s.subjects.join(', ') : null} onPress={() => setEditing('subjects')} />
      </View>

      <View className="gap-3">
        <Text className="text-lg font-semibold">기록</Text>
        {history.isPending ? (
          <Skeleton className="h-32 rounded-xl" />
        ) : history.data?.length === 0 ? (
          <EmptyState emoji="📒" title="아직 기록이 없어요" />
        ) : (
          <View className="rounded-xl bg-card px-5">
            {history.data?.map((d, i) => (
              <View key={`${d.date}${d.className}`} className={cn('gap-2 py-3', i > 0 && 'border-t border-border')}>
                <View className="flex-row items-baseline gap-2">
                  <Text className="font-semibold">{md(d.date)}</Text>
                  <Text className="text-sm text-muted-foreground">{d.className}</Text>
                  {d.grade && <Text className="ml-auto text-sm font-semibold">성취도 {GRADE[d.grade]}</Text>}
                </View>
                <View className="flex-row flex-wrap gap-2">
                  {d.absent && <Text className="rounded-md bg-muted px-2 py-1 text-sm">결석</Text>}
                  {d.homework.map((h) => (
                    <Text key={h.title} className={cn('rounded-md px-2 py-1 text-sm', STATUS_COLOR[h.status])}>
                      {h.title} · {STATUS[h.status]}
                    </Text>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <ErrorText error={retire.error ?? restore.error} />
      {s.leftAt ? (
        <Button variant="outline" className="h-11 self-start rounded-xl" disabled={restore.isPending} onPress={() => restore.mutate(s.id)}>
          <Text>복귀</Text>
        </Button>
      ) : (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="h-11 self-start rounded-xl">
              <Text className="text-destructive">퇴원 처리</Text>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{s.name} · 퇴원 처리</AlertDialogTitle>
              <AlertDialogDescription>로그인할 수 없게 되고 명단에서 빠져요. 기록은 남고, 복귀하면 새 코드를 받아요.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>
                <Text>취소</Text>
              </AlertDialogCancel>
              <AlertDialogAction className="bg-destructive" onPress={() => retire.mutate(s.id)}>
                <Text>퇴원</Text>
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      <EditTextDialog
        open={editing === 'name'}
        onOpenChange={close}
        title={`${s.name} · 이름 수정`}
        initial={s.name}
        maxLength={30}
        onSave={(name) => rename.mutateAsync({ userId: s.id, name })}
      />
      <EditTextDialog
        open={editing === 'age'}
        onOpenChange={close}
        title={`${s.name} · 나이 수정`}
        initial={s.age?.toString() ?? ''}
        maxLength={3}
        keyboardType="number-pad"
        allowEmpty
        onSave={(v) => updateProfile.mutateAsync({ age: parseAge(v) })}
      />
      <EditTextDialog
        open={editing === 'school'}
        onOpenChange={close}
        title={`${s.name} · 학교 수정`}
        initial={s.school ?? ''}
        allowEmpty
        onSave={(school) => updateProfile.mutateAsync({ school: school || null })}
      />
      <EditTextDialog
        open={editing === 'subjects'}
        onOpenChange={close}
        title={`${s.name} · 과목 수정`}
        initial={s.subjects.join(', ')}
        maxLength={200}
        allowEmpty
        onSave={(v) => updateProfile.mutateAsync({ subjects: parseSubjects(v) })}
      />
      {showCode && <CodeDialog open onOpenChange={setShowCode} student={s} />}
    </ScrollView>
  )
}

function ProfileRow({ label, value, onPress }: { label: string; value: string | null; onPress: () => void }) {
  return (
    <View className="flex-row items-center gap-4">
      <Text className="w-10 text-sm text-muted-foreground">{label}</Text>
      <Tappable onPress={onPress} label={label} className={value ? '' : 'text-muted-foreground'}>
        {value ?? '-'}
      </Tappable>
    </View>
  )
}
