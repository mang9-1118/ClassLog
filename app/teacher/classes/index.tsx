import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { EditTextDialog } from '@/components/EditTextDialog'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Text } from '@/components/ui/text'
import { scheduleText } from '@/features/classes/format'
import { useClasses, useCreateClass, type ClassSummary } from '@/features/classes/queries'
import { useSession } from '@/stores/session'

export default function ClassesScreen() {
  const member = useSession((s) => s.member)!
  const classes = useClasses()
  const create = useCreateClass()
  const [creating, setCreating] = useState(false)
  const isOwner = member.role === 'owner'

  // 내가 담당하는 반을 위로, 나머지는 구분선 아래로
  const all = classes.data ?? []
  const mine = all.filter((c) => c.teacherId === member.userId)
  const others = all.filter((c) => c.teacherId !== member.userId)

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 p-4 md:p-8">
      <View className="h-11 flex-row items-center justify-between">
        <Text className="text-2xl font-bold">반 관리</Text>
        {isOwner && (
          <Button className="h-11 rounded-xl px-4" onPress={() => setCreating(true)}>
            <Text>반 만들기</Text>
          </Button>
        )}
      </View>

      {classes.isPending ? (
        <View className="gap-3 md:flex-row">
          <Skeleton className="h-32 rounded-xl md:flex-1" />
          <Skeleton className="h-32 rounded-xl md:flex-1" />
        </View>
      ) : all.length === 0 ? (
        <EmptyState emoji="🏫" title={isOwner ? '아직 반이 없어요. 첫 반을 만들어 보세요!' : '아직 반이 없어요'} />
      ) : mine.length > 0 && others.length > 0 ? (
        <>
          <ClassGrid classes={mine} />
          <View className="flex-row items-center gap-3 pt-2">
            <Text className="text-sm font-medium text-muted-foreground">다른 반</Text>
            <View className="h-px flex-1 bg-border" />
          </View>
          <ClassGrid classes={others} />
        </>
      ) : (
        <ClassGrid classes={all} />
      )}

      <EditTextDialog
        open={creating}
        onOpenChange={setCreating}
        title="새 반 · 이름"
        initial=""
        onSave={async (name) => {
          const id = await create.mutateAsync(name)
          router.push(`/teacher/classes/${id}`)
        }}
      />
    </ScrollView>
  )
}

function ClassGrid({ classes }: { classes: ClassSummary[] }) {
  return (
    <View className="flex-row flex-wrap gap-3">
      {classes.map((c) => (
        <Pressable
          key={c.id}
          onPress={() => router.push(`/teacher/classes/${c.id}`)}
          accessibilityRole="button"
          accessibilityLabel={c.name}
          className="w-full gap-2 rounded-xl border border-border bg-card p-5 active:opacity-70 md:w-[48%] lg:w-[31%]"
        >
          <View className="flex-row items-baseline justify-between gap-2">
            <Text className="flex-1 text-lg font-bold" numberOfLines={1}>
              {c.name}
            </Text>
            <Text className="font-semibold text-primary">{c.studentCount}명</Text>
          </View>
          <Text className="text-sm text-muted-foreground">{scheduleText(c.schedules)}</Text>
          {c.teacherName && <Text className="text-sm text-muted-foreground">담당 {c.teacherName}</Text>}
        </Pressable>
      ))}
    </View>
  )
}
