import { useState } from 'react'
import { View } from 'react-native'
import { ErrorText } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string // 무엇을 고치는지 (예: '중등 수학반 · 이름 수정')
  initial: string
  maxLength?: number
  keyboardType?: 'default' | 'number-pad'
  allowEmpty?: boolean // 비워서 지우는 것을 허용 (학교·과목처럼 선택 항목)
  onSave: (value: string) => Promise<unknown>
}

// 값 하나를 고치는 다이얼로그. 내용은 열릴 때마다 새로 만들어져 입력값이 initial로 시작한다
export function EditTextDialog({ open, onOpenChange, title, ...rest }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[90vw] max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <EditForm title={title} close={() => onOpenChange(false)} {...rest} />
      </DialogContent>
    </Dialog>
  )
}

function EditForm({ title, initial, maxLength = 50, keyboardType = 'default', allowEmpty = false, onSave, close }: Omit<Props, 'open' | 'onOpenChange'> & { close: () => void }) {
  const [value, setValue] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const save = async () => {
    setSaving(true)
    try {
      await onSave(value.trim())
      close()
    } catch (e) {
      setError(e as Error)
      setSaving(false)
    }
  }
  return (
    <>
      <View className="gap-2">
        <Input value={value} onChangeText={setValue} maxLength={maxLength} keyboardType={keyboardType} autoFocus className="h-12 rounded-xl" onSubmitEditing={save} accessibilityLabel={title} />
        <ErrorText error={error} />
      </View>
      <DialogFooter>
        <Button className="h-11 rounded-xl" disabled={saving || (!allowEmpty && !value.trim()) || value.trim() === initial} onPress={save}>
          <Text>저장</Text>
        </Button>
      </DialogFooter>
    </>
  )
}
