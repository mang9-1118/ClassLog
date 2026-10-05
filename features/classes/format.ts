import { WEEKDAYS } from '@/lib/date'
import type { Schedule } from './queries'

export const scheduleText = (schedules: Schedule[]) =>
  schedules.length === 0 ? '시간표 없음' : schedules.map((s) => `${WEEKDAYS[s.weekday]} ${s.start}~${s.end}`).join(' · ')

// 이름·코드 목록 (복사해서 학생들에게 나눠 줄 때). 탭으로 구분해 엑셀에 붙여도 칸이 나뉜다
export const codeList = (students: { name: string; code: string | null }[]) =>
  students.map((s) => `${s.name}\t${s.code ?? ''}`).join('\n')
