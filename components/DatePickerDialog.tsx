import { useColorScheme } from 'nativewind'
import { Calendar, LocaleConfig } from 'react-native-calendars'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { WEEKDAYS } from '@/lib/date'
import { THEME } from '@/lib/theme'

LocaleConfig.locales.ko = {
  monthNames: Array.from({ length: 12 }, (_, i) => `${i + 1}월`),
  monthNamesShort: Array.from({ length: 12 }, (_, i) => `${i + 1}월`),
  dayNames: WEEKDAYS.map((d) => `${d}요일`),
  dayNamesShort: [...WEEKDAYS],
  today: '오늘',
}
LocaleConfig.defaultLocale = 'ko'

// 날짜 하나 고르기. 제목에는 무엇의 날짜인지 넣는다 (예: '중등 수학반 · 수업 날짜')
export function DatePickerDialog({
  open,
  onOpenChange,
  title,
  value,
  minDate,
  maxDate,
  onSelect,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  value: string
  minDate?: string
  maxDate?: string
  onSelect: (date: string) => void
}) {
  const { colorScheme } = useColorScheme()
  const t = THEME[colorScheme ?? 'light']
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <Calendar
          key={colorScheme} // 테마가 바뀌면 다시 그린다 (달력은 처음 받은 색을 계속 씀)
          current={value}
          minDate={minDate}
          maxDate={maxDate}
          monthFormat="yyyy년 M월"
          markedDates={{ [value]: { selected: true, selectedColor: t.primary } }}
          onDayPress={(d) => {
            onSelect(d.dateString)
            onOpenChange(false)
          }}
          theme={{
            calendarBackground: 'transparent',
            dayTextColor: t.foreground,
            monthTextColor: t.foreground,
            textDisabledColor: colorScheme === 'dark' ? '#475569' : '#CBD5E1', // 고를 수 없는 날(미래 등)
            todayTextColor: t.primary,
            arrowColor: t.primary,
            textSectionTitleColor: t.mutedForeground,
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
