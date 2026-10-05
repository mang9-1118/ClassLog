import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { EmptyState } from '@/components/EmptyState'
import { ErrorText, Field } from '@/components/Field'
import { Tappable } from '@/components/Tappable'
import { TargetPicker } from '@/components/TargetPicker'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Text } from '@/components/ui/text'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { useDeleteNotice, useNotices, useSaveNotice, type Notice } from './queries'

const when = (iso: string) => new Date(iso).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric', timeZone: 'Asia/Seoul' })

// 공지 목록(최신순). 누르면 내용이 펼쳐진다. canEdit(원장·선생님)이면 쓰기·수정·삭제
export function NoticesScreen({ canEdit, title = '공지사항' }: { canEdit: boolean; title?: string }) {
  const notices = useNotices()
  const [open, setOpen] = useState<string | null>(null)
  const [editing, setEditing] = useState<Notice | 'new' | null>(null)

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 p-4 md:p-8">
      <View className="h-11 flex-row items-center justify-between">
        <Text className="text-2xl font-bold">{title}</Text>
        {canEdit && (
          <Button className="h-11 rounded-xl px-4" onPress={() => setEditing('new')}>
            <Text>공지 쓰기</Text>
          </Button>
        )}
      </View>

      {notices.isPending ? (
        <View className="gap-3">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
        </View>
      ) : notices.data?.length === 0 ? (
        <EmptyState emoji="📭" title="아직 공지가 없어요" />
      ) : (
        <View className="gap-3">
          {notices.data?.map((n) => {
            const expanded = open === n.id
            const toggle = () => setOpen(expanded ? null : n.id)
            const meta = (
              <View className="flex-row items-center gap-2">
                <Text className={cn('rounded-md px-2 py-0.5 text-xs font-semibold', n.classId ? 'bg-accent text-accent-foreground' : 'bg-primary text-primary-foreground')}>
                  {n.className ?? '학원 전체'}
                </Text>
                <Text className="text-sm text-muted-foreground">{[when(n.createdAt), n.authorName].filter(Boolean).join(' · ')}</Text>
              </View>
            )
            const body = n.body ? (
              <Text className="text-muted-foreground" numberOfLines={expanded ? undefined : 2}>
                {n.body}
              </Text>
            ) : null
            // 원장·선생님: 제목을 누르면 수정, 내용을 누르면 펼침 (누르는 영역을 겹치지 않는다)
            if (canEdit) {
              return (
                <View key={n.id} className="gap-2 rounded-xl bg-card p-5">
                  {meta}
                  <Tappable onPress={() => setEditing(n)} className="text-lg font-bold" label={`${n.title} 수정`}>
                    {n.title}
                  </Tappable>
                  {body && (
                    <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={`${n.title} 공지`} aria-expanded={expanded}>
                      {body}
                    </Pressable>
                  )}
                </View>
              )
            }
            // 학생: 카드 어디를 눌러도 펼침
            return (
              <Pressable
                key={n.id}
                onPress={toggle}
                accessibilityRole="button"
                accessibilityLabel={`${n.title} 공지`}
                aria-expanded={expanded}
                className="gap-2 rounded-xl bg-card p-5 active:opacity-80"
              >
                {meta}
                <Text className="text-lg font-bold">{n.title}</Text>
                {body}
              </Pressable>
            )
          })}
        </View>
      )}

      {editing && <NoticeDialog notice={editing === 'new' ? undefined : editing} close={() => setEditing(null)} />}
    </ScrollView>
  )
}

function NoticeDialog({ notice, close }: { notice?: Notice; close: () => void }) {
  const save = useSaveNotice()
  const remove = useDeleteNotice()
  const [title, setTitle] = useState(notice?.title ?? '')
  const [body, setBody] = useState(notice?.body ?? '')
  const [classId, setClassId] = useState<string | null>(notice?.classId ?? null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className="w-[92vw] max-w-lg">
        <DialogHeader>
          <DialogTitle>{notice ? `${notice.title} · 공지 수정` : '새 공지'}</DialogTitle>
        </DialogHeader>
        <ScrollView className="max-h-[70vh]" keyboardShouldPersistTaps="handled" contentContainerClassName="gap-4">
          <TargetPicker value={classId} onChange={setClassId} />
          <Field id="notice-title" label="제목" value={title} onChangeText={setTitle} maxLength={100} autoFocus={!notice} />
          <View className="gap-2">
            <Label nativeID="notice-body">내용</Label>
            <Textarea value={body} onChangeText={setBody} accessibilityLabel="내용" className="min-h-40 rounded-xl" maxLength={3000} />
          </View>
          <ErrorText error={save.error ?? remove.error} />
        </ScrollView>
        <DialogFooter className="flex-row gap-2">
          {notice &&
            (confirmDelete ? (
              <Button variant="destructive" className="h-11 rounded-xl" disabled={remove.isPending} onPress={() => remove.mutate(notice.id, { onSuccess: close })}>
                <Text>삭제하기</Text>
              </Button>
            ) : (
              <Button variant="ghost" className="h-11 rounded-xl" onPress={() => setConfirmDelete(true)}>
                <Text className="text-destructive">삭제</Text>
              </Button>
            ))}
          <Button
            className="h-11 flex-1 rounded-xl"
            disabled={save.isPending || !title.trim()}
            onPress={() => save.mutate({ id: notice?.id, title, body, classId }, { onSuccess: close })}
          >
            <Text>{notice ? '저장' : '올리기'}</Text>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
