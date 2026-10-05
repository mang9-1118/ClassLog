// Streak 규칙 (PLAN.md 4절)
// - 숙제 마감일 단위. 학생이 다니는 모든 반을 합쳐서 판단한다
// - 그날 검사된 숙제가 모두 '완료'면 +1, 하나라도 미흡·안함이면 0으로 끊긴다
// - 결석한 수업의 숙제, 아직 검사 전인 숙제는 빼고, 남는 숙제가 없는 날은 건너뛴다

export type HomeworkStatus = 'done' | 'partial' | 'none'

export interface HomeworkResult {
  date: string // 마감일 'YYYY-MM-DD'
  status: HomeworkStatus | null // null = 검사 전
  absent: boolean // 그날 그 반 수업에 결석
}

export type DayResult = 'done' | 'broken'

// 날짜별 결과. 셀 수 있는(검사됐고 결석 아닌) 숙제가 없는 날은 들어가지 않는다
export function dayResults(results: HomeworkResult[]): Map<string, { result: DayResult; done: number }> {
  const days = new Map<string, { result: DayResult; done: number }>()
  for (const r of results) {
    if (r.absent || r.status === null) continue
    const day = days.get(r.date) ?? { result: 'done' as DayResult, done: 0 }
    if (r.status === 'done') day.done++
    else day.result = 'broken'
    days.set(r.date, day)
  }
  return days
}

// 가장 최근 날부터 거슬러 올라가며 '모두 완료'인 날을 센다
export function streak(results: HomeworkResult[]): number {
  const days = [...dayResults(results).entries()].sort(([a], [b]) => b.localeCompare(a))
  let count = 0
  for (const [, day] of days) {
    if (day.result === 'broken') break
    count++
  }
  return count
}

// ponytail: 규칙 확인용. `node --experimental-strip-types lib/streak.ts`로 돌리면 assert만 실행된다
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('streak.ts')) {
  const assert = (ok: boolean, msg: string) => {
    if (!ok) throw new Error(msg)
  }
  const r = (date: string, status: HomeworkStatus | null, absent = false): HomeworkResult => ({ date, status, absent })

  assert(streak([]) === 0, '숙제 없으면 0')
  assert(streak([r('10-01', 'done'), r('10-03', 'done'), r('10-05', 'done')]) === 3, '세 날 모두 완료 → 3')
  assert(streak([r('10-05', 'done'), r('10-05', 'done')]) === 1, '같은 날 숙제 두 개는 하루 → 1')
  assert(streak([r('10-01', 'done'), r('10-03', 'partial'), r('10-05', 'done')]) === 1, '미흡에서 끊김 → 최근 1')
  assert(streak([r('10-03', 'done'), r('10-05', 'done'), r('10-05', 'none')]) === 0, '오늘 하나라도 안함 → 0')
  assert(streak([r('10-01', 'done'), r('10-03', 'none', true), r('10-05', 'done')]) === 2, '결석한 날은 건너뜀')
  assert(streak([r('10-01', 'done'), r('10-03', null), r('10-05', 'done')]) === 2, '검사 전은 건너뜀')
  assert(streak([r('10-03', 'done'), r('10-05', null)]) === 1, '오늘 숙제가 아직 검사 전이어도 이어짐')
  assert(streak([r('10-05', 'done'), r('10-05', 'partial', true)]) === 1, '같은 날 다른 반 결석분은 빼고 판단')
  assert(dayResults([r('10-05', 'done'), r('10-05', 'done')]).get('10-05')?.done === 2, '하루 완료 개수')
  console.log('streak.ts ok')
}
