import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { ErrorText, Field } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Text } from '@/components/ui/text'
import { codeList } from '@/features/classes/format'
import { CopyButton } from '@/features/classes/StudentDialogs'
import { parseAge, parseSubjects, useAddStudent } from './queries'

type Props = { open: boolean; onOpenChange: (open: boolean) => void; academyName: string }

// 원장이 학생을 한 명씩 추가한다. 추가할 때마다 입력칸이 비워지고, 만든 학생·코드가 아래에 쌓인다
export function AddStudentDialog({ open, onOpenChange, academyName }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-md">
        <DialogHeader>
          <DialogTitle>{academyName} · 학생 추가</DialogTitle>
        </DialogHeader>
        <AddStudentForm />
      </DialogContent>
    </Dialog>
  )
}

const EMPTY = { name: '', age: '', school: '', subjects: '' }

function AddStudentForm() {
  const add = useAddStudent()
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState<Error | null>(null)
  const [created, setCreated] = useState<{ name: string; code: string }[]>([])
  const set = (key: keyof typeof EMPTY) => (value: string) => setForm((f) => ({ ...f, [key]: value }))

  const submit = async () => {
    setError(null)
    try {
      const student = await add.mutateAsync({
        name: form.name.trim(),
        age: parseAge(form.age),
        school: form.school.trim() || null,
        subjects: parseSubjects(form.subjects),
      })
      setCreated((c) => [...c, { name: student.name, code: student.code }])
      setForm(EMPTY)
    } catch (e) {
      setError(e as Error)
    }
  }

  return (
    <>
      <View className="gap-3">
        <Field id="new-name" label="이름" value={form.name} onChangeText={set('name')} maxLength={30} autoFocus />
        <View className="flex-row gap-3">
          <View className="w-24">
            <Field id="new-age" label="나이" value={form.age} onChangeText={set('age')} keyboardType="number-pad" maxLength={3} />
          </View>
          <View className="flex-1">
            <Field id="new-school" label="학교" value={form.school} onChangeText={set('school')} maxLength={50} />
          </View>
        </View>
        <Field id="new-subjects" label="과목" value={form.subjects} onChangeText={set('subjects')} placeholder="수학, 영어" maxLength={200} />
        <ErrorText error={error} />
        <Button className="h-12 rounded-xl" disabled={add.isPending || !form.name.trim()} onPress={submit}>
          <Text>추가</Text>
        </Button>
      </View>

      {created.length > 0 && (
        <>
          <ScrollView className="max-h-48 rounded-xl bg-muted/50 px-4">
            {created.map((s) => (
              <View key={s.code} className="flex-row justify-between border-b border-border py-2 last:border-b-0">
                <Text>{s.name}</Text>
                <Text selectable className="font-mono font-semibold tracking-widest">
                  {s.code}
                </Text>
              </View>
            ))}
          </ScrollView>
          <DialogFooter>
            <CopyButton text={codeList(created)} label={`${created.length}명 이름·코드 복사`} />
          </DialogFooter>
        </>
      )}
    </>
  )
}
