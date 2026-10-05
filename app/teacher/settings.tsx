import { Redirect } from 'expo-router'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { EditTextDialog } from '@/components/EditTextDialog'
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
import { useTeachers } from '@/features/classes/queries'
import { CopyButton } from '@/features/classes/StudentDialogs'
import { useRegenerateTeacherCode, useRemoveTeacher, useRenameAcademy, useTeacherCode } from '@/features/settings/queries'
import { useSession } from '@/stores/session'

// 원장 전용: 학원 이름, 선생님 초대 코드, 선생님 목록
export default function SettingsScreen() {
  const member = useSession((s) => s.member)
  const code = useTeacherCode()
  const regenerate = useRegenerateTeacherCode()
  const rename = useRenameAcademy()
  const teachers = useTeachers()
  const removeTeacher = useRemoveTeacher()
  const [editing, setEditing] = useState(false)
  if (member?.role !== 'owner') return <Redirect href="/teacher" />

  const staff = teachers.data?.filter((t) => t.role === 'teacher') ?? []

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-6 p-4 md:p-8">
      <Text className="text-2xl font-bold">학원 설정</Text>

      <View className="gap-1 rounded-xl bg-card p-5">
        <Text className="text-sm text-muted-foreground">학원 이름</Text>
        <Tappable onPress={() => setEditing(true)} className="text-xl font-bold" label="학원 이름">
          {member.academyName}
        </Tappable>
      </View>

      <View className="gap-3 rounded-xl bg-card p-5">
        <Text className="text-sm text-muted-foreground">선생님 초대 코드</Text>
        {code.isPending ? (
          <Skeleton className="h-10 w-48" />
        ) : (
          <Text selectable className="font-mono text-3xl font-bold tracking-[6px]">
            {code.data}
          </Text>
        )}
        <ErrorText error={regenerate.error} />
        <View className="flex-row gap-2">
          {code.data && <CopyButton text={code.data} label="복사" />}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="h-11 rounded-xl" disabled={regenerate.isPending}>
                <Text>새 코드</Text>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{member.academyName} · 선생님 초대 코드 변경</AlertDialogTitle>
                <AlertDialogDescription>지금 코드로는 더 이상 합류할 수 없어요. 이미 합류한 선생님은 그대로예요.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>
                  <Text>취소</Text>
                </AlertDialogCancel>
                <AlertDialogAction onPress={() => regenerate.mutate()}>
                  <Text>변경</Text>
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </View>
      </View>

      <View className="gap-3">
        <Text className="text-lg font-semibold">선생님 {staff.length}명</Text>
        <ErrorText error={removeTeacher.error} />
        {staff.length > 0 && (
          <View className="rounded-xl bg-card px-5">
            {staff.map((t, i) => (
              <View key={t.id} className={`flex-row items-center justify-between py-3 ${i > 0 ? 'border-t border-border' : ''}`}>
                <Text className="font-medium">{t.name}</Text>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" className="h-10 rounded-xl">
                      <Text className="text-destructive">내보내기</Text>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t.name} · 내보내기</AlertDialogTitle>
                      <AlertDialogDescription>학원에서 빠지고 이 학원 화면에 들어올 수 없어요. 쓴 공지와 기록은 남아요.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>
                        <Text>취소</Text>
                      </AlertDialogCancel>
                      <AlertDialogAction className="bg-destructive" onPress={() => removeTeacher.mutate(t.id)}>
                        <Text>내보내기</Text>
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </View>
            ))}
          </View>
        )}
      </View>

      <EditTextDialog
        open={editing}
        onOpenChange={setEditing}
        title={`${member.academyName} · 학원 이름 수정`}
        initial={member.academyName}
        onSave={(name) => rename.mutateAsync(name)}
      />
    </ScrollView>
  )
}
