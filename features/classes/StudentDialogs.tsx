import * as Clipboard from 'expo-clipboard'
import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { ErrorText } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'
import { profileText, useAllStudents } from '@/features/students/queries'
import { cn } from '@/lib/utils'
import { useEnroll, useStudentAction, useTeachers, useUnenroll } from './queries'

type DialogProps = { open: boolean; onOpenChange: (open: boolean) => void }

// 복사 버튼: 누르면 잠깐 '복사됨'으로 바뀐다
export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const [result, setResult] = useState<'복사됨 ✓' | '복사 실패' | null>(null)
  return (
    <Button
      variant="outline"
      className={cn('h-11 rounded-xl', className)}
      onPress={async () => {
        // 브라우저가 복사를 막으면(https가 아닌 주소 등) false가 온다
        setResult(await Clipboard.setStringAsync(text) ? '복사됨 ✓' : '복사 실패')
        setTimeout(() => setResult(null), 1500)
      }}
    >
      <Text>{result ?? label}</Text>
    </Button>
  )
}

// 학원의 기존 학생을 이 반에 넣거나 뺀다. 누를 때마다 바로 반영
export function AssignDialog({ open, onOpenChange, classId, className, enrolled }: DialogProps & { classId: string; className: string; enrolled: string[] }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-md">
        <DialogHeader>
          <DialogTitle>{className} · 학생 배정</DialogTitle>
        </DialogHeader>
        <AssignForm classId={classId} enrolled={enrolled} />
      </DialogContent>
    </Dialog>
  )
}

// 검색어가 없으면 이 반 학생만, 있으면 이름·학교로 찾은 학생만 보인다 (학원 전체를 늘어놓지 않는다)
function AssignForm({ classId, enrolled }: { classId: string; enrolled: string[] }) {
  const students = useAllStudents()
  const enroll = useEnroll(classId)
  const unenroll = useUnenroll(classId)
  const [query, setQuery] = useState('')
  const busy = enroll.isPending || unenroll.isPending
  const q = query.trim()
  const active = students.data?.filter((s) => !s.leftAt) ?? []
  const shown = q ? active.filter((s) => s.name.includes(q) || s.school?.includes(q)).slice(0, 30) : active.filter((s) => enrolled.includes(s.id))

  return (
    <>
      <Input value={query} onChangeText={setQuery} placeholder="이름·학교 검색" accessibilityLabel="학생 검색" autoFocus className="h-11 rounded-xl" />
      <Text className="text-sm text-muted-foreground">{q ? `검색 결과 ${shown.length}명` : `이 반 학생 ${shown.length}명`}</Text>
      <ScrollView className="max-h-80">
        <View className="gap-2">
          {shown.map((s) => {
            const on = enrolled.includes(s.id)
            const profile = profileText(s)
            return (
              <Pressable
                key={s.id}
                disabled={busy}
                onPress={() => (on ? unenroll.mutate(s.id) : enroll.mutate([s.id]))}
                accessibilityRole="checkbox"
                aria-checked={on}
                accessibilityLabel={s.name}
                className={cn('min-h-12 flex-row items-center gap-3 rounded-xl border border-border px-4 py-2', on && 'border-primary bg-primary')}
              >
                <Text className={cn('font-semibold', on && 'text-primary-foreground')}>{s.name}</Text>
                {profile ? (
                  <Text className={cn('flex-1 text-sm text-muted-foreground', on && 'text-primary-foreground/80')} numberOfLines={1}>
                    {profile}
                  </Text>
                ) : null}
              </Pressable>
            )
          })}
        </View>
      </ScrollView>
      <ErrorText error={enroll.error ?? unenroll.error} />
    </>
  )
}

// 학생 코드 보기·복사·재발급. 재발급은 한 번 더 눌러 확인한다
export function CodeDialog({ open, onOpenChange, student }: DialogProps & { student: { id: string; name: string; code: string | null } }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[90vw] max-w-sm">
        <DialogHeader>
          <DialogTitle>{student.name} · 로그인 코드</DialogTitle>
        </DialogHeader>
        <CodeView student={student} />
      </DialogContent>
    </Dialog>
  )
}

function CodeView({ student }: { student: { id: string; name: string; code: string | null } }) {
  const reissue = useStudentAction('reissue')
  const [confirming, setConfirming] = useState(false)
  const code = reissue.data?.code ?? student.code ?? ''
  return (
    <>
      {confirming && <Text className="text-muted-foreground">새 코드를 만들면 지금 코드로는 로그인할 수 없어요</Text>}
      <Text selectable className="py-4 text-center font-mono text-4xl font-bold tracking-[8px]">
        {code}
      </Text>
      <ErrorText error={reissue.error} />
      <DialogFooter className="flex-row gap-2">
        {confirming ? (
          <Button
            variant="destructive"
            className="h-11 flex-1 rounded-xl"
            disabled={reissue.isPending}
            onPress={() => reissue.mutate(student.id, { onSuccess: () => setConfirming(false) })}
          >
            <Text>재발급하기</Text>
          </Button>
        ) : (
          <Button variant="outline" className="h-11 flex-1 rounded-xl" onPress={() => setConfirming(true)}>
            <Text>재발급</Text>
          </Button>
        )}
        <CopyButton text={code} label="복사" className="flex-1" />
      </DialogFooter>
    </>
  )
}

// 담당 선생님 지정
export function TeacherDialog({
  open,
  onOpenChange,
  className,
  current,
  onSelect,
}: DialogProps & { className: string; current: string | null; onSelect: (teacherId: string | null) => Promise<unknown> }) {
  const teachers = useTeachers()
  const options = [{ id: null, name: '담당 없음' }, ...(teachers.data ?? [])]
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[90vw] max-w-sm">
        <DialogHeader>
          <DialogTitle>{className} · 담당 선생님</DialogTitle>
        </DialogHeader>
        <View className="gap-2">
          {options.map((t) => (
            <Pressable
              key={t.id ?? 'none'}
              onPress={async () => {
                await onSelect(t.id)
                onOpenChange(false)
              }}
              accessibilityRole="radio"
              aria-checked={current === t.id}
              className={cn('h-12 justify-center rounded-xl border border-border px-4', current === t.id && 'border-primary bg-accent')}
            >
              <Text className="font-medium">{t.name}</Text>
            </Pressable>
          ))}
        </View>
      </DialogContent>
    </Dialog>
  )
}
