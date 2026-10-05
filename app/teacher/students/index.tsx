import { router } from 'expo-router'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { EmptyState } from '@/components/EmptyState'
import { Tappable } from '@/components/Tappable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Text } from '@/components/ui/text'
import { CodeDialog } from '@/features/classes/StudentDialogs'
import { AddStudentDialog } from '@/features/students/AddStudentDialog'
import { profileText, useAllStudents, type StudentRow } from '@/features/students/queries'
import { cn } from '@/lib/utils'
import { useSession } from '@/stores/session'

// 학원 전체 학생 목록(나이순, 나이마다 구분선). 학생 추가는 원장만
export default function StudentsScreen() {
  const academyName = useSession((s) => s.member?.academyName ?? '')
  const isOwner = useSession((s) => s.member?.role === 'owner')
  const students = useAllStudents()
  const [adding, setAdding] = useState(false)
  const [codeOf, setCodeOf] = useState<StudentRow | null>(null)
  const [query, setQuery] = useState('')
  const [showLeft, setShowLeft] = useState(false)

  const q = query.trim()
  const match = (s: StudentRow) => !q || [s.name, s.school, ...s.subjects, ...s.classes].some((v) => v?.includes(q))
  const active = students.data?.filter((s) => !s.leftAt && match(s)) ?? []
  const left = students.data?.filter((s) => s.leftAt && match(s)) ?? []

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 p-4 md:p-8" keyboardShouldPersistTaps="handled">
      <View className="h-11 flex-row items-center justify-between">
        <Text className="text-2xl font-bold">학생 관리</Text>
        {isOwner && (
          <Button className="h-11 rounded-xl px-4" onPress={() => setAdding(true)}>
            <Text>학생 추가</Text>
          </Button>
        )}
      </View>

      {students.isPending ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : students.data?.length === 0 ? (
        <EmptyState emoji="🎒" title={isOwner ? '아직 학생이 없어요. 첫 학생을 추가해 보세요!' : '아직 학생이 없어요'} />
      ) : (
        <>
          <Input value={query} onChangeText={setQuery} placeholder="이름·학교·과목·반 검색" accessibilityLabel="학생 검색" className="h-11 rounded-xl" />
          <Text className="font-semibold">학생 {active.length}명</Text>
          {byAge(active).map(([label, group]) => (
            <View key={label} className="gap-2">
              <View className="flex-row items-center gap-3 pt-1">
                <Text className="text-sm font-medium text-muted-foreground">{label}</Text>
                <View className="h-px flex-1 bg-border" />
              </View>
              <View className="rounded-xl bg-card px-5">
                {group.map((s, i) => (
                  <StudentItem key={s.id} student={s} first={i === 0} onCode={() => setCodeOf(s)} />
                ))}
              </View>
            </View>
          ))}
          {left.length > 0 && (
            <View className="gap-2">
              <Tappable onPress={() => setShowLeft(!showLeft)} className="text-sm text-muted-foreground">
                퇴원 {left.length}명 {showLeft ? '▴' : '▾'}
              </Tappable>
              {showLeft && (
                <View className="rounded-xl bg-card px-5 opacity-70">
                  {left.map((s, i) => (
                    <StudentItem key={s.id} student={s} first={i === 0} />
                  ))}
                </View>
              )}
            </View>
          )}
        </>
      )}

      <AddStudentDialog open={adding} onOpenChange={setAdding} academyName={academyName} />
      {codeOf && <CodeDialog open onOpenChange={(o) => !o && setCodeOf(null)} student={codeOf} />}
    </ScrollView>
  )
}

// 나이 오름차순으로 묶는다. 나이를 안 적은 학생은 맨 아래 '나이 미입력'
function byAge(students: StudentRow[]): [string, StudentRow[]][] {
  const groups = new Map<number | null, StudentRow[]>()
  for (const s of students) groups.set(s.age, [...(groups.get(s.age) ?? []), s])
  return [...groups.entries()]
    .sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity))
    .map(([age, group]) => [age == null ? '나이 미입력' : `${age}세`, group])
}

function StudentItem({ student: s, first, onCode }: { student: StudentRow; first: boolean; onCode?: () => void }) {
  const profile = profileText({ ...s, age: null }) // 나이는 구분선에 이미 있다
  return (
    <View className={cn('flex-row items-center gap-3 py-3', !first && 'border-t border-border')}>
      <View className="flex-1 gap-1">
        <Tappable onPress={() => router.push(`/teacher/students/${s.id}`)} className="text-base font-semibold" label={`${s.name} 정보`}>
          {s.name}
        </Tappable>
        {profile ? <Text className="text-sm text-muted-foreground">{profile}</Text> : null}
        {s.classes.length > 0 && <Text className="text-sm text-muted-foreground">{s.classes.join(' · ')}</Text>}
      </View>
      {onCode && (
        <Tappable onPress={onCode} className="font-mono tracking-widest text-muted-foreground" label={`${s.name} 코드`}>
          {s.code ?? '-'}
        </Tappable>
      )}
    </View>
  )
}
