export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

// 한국 시간 기준 오늘 'YYYY-MM-DD'. toISOString()은 UTC라 오전 9시 전에는 어제 날짜가 나온다
export const todayKST = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date())

// 'YYYY-MM-DD'는 달력 날짜일 뿐이라 시간대가 끼지 않게 UTC 자정으로 계산한다
const toUTC = (date: string) => new Date(`${date}T00:00:00Z`)
const fromUTC = (d: Date) => d.toISOString().slice(0, 10)

export const weekdayOf = (date: string) => toUTC(date).getUTCDay()

export const addDays = (date: string, days: number) => {
  const d = toUTC(date)
  d.setUTCDate(d.getUTCDate() + days)
  return fromUTC(d)
}

// date 다음 날부터 수업 요일 중 가장 가까운 날. 시간표가 없으면 일주일 뒤
export function nextLessonDate(date: string, weekdays: number[]) {
  for (let i = 1; i <= 7; i++) {
    const next = addDays(date, i)
    if (weekdays.includes(weekdayOf(next))) return next
  }
  return addDays(date, 7)
}

// DB time '19:00:00' → '19:00'
export const hhmm = (time: string) => time.slice(0, 5)

// '2026-10-05' → '10/5'
export const md = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`

// '2026-10-05' → '10/5(월)'
export const mdw = (date: string) => `${md(date)}(${WEEKDAYS[weekdayOf(date)]})`

// ponytail: 날짜 계산 확인용. `node --experimental-strip-types lib/date.ts`로 돌리면 assert만 실행된다
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('date.ts')) {
  const assert = (ok: boolean, msg: string) => {
    if (!ok) throw new Error(msg)
  }
  assert(addDays('2026-12-31', 1) === '2027-01-01', '연말 넘어가기')
  assert(weekdayOf('2026-10-05') === 1, '2026-10-05는 월요일')
  assert(nextLessonDate('2026-10-05', [1, 3]) === '2026-10-07', '월 다음 수업은 수')
  assert(nextLessonDate('2026-10-07', [1, 3]) === '2026-10-12', '수 다음 수업은 다음 주 월')
  assert(nextLessonDate('2026-10-05', []) === '2026-10-12', '시간표 없으면 일주일 뒤')
  assert(mdw('2026-10-07') === '10/7(수)', 'mdw')
  console.log('date.ts ok')
}
