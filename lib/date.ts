export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

// 한국 시간 기준 오늘 'YYYY-MM-DD'. toISOString()은 UTC라 오전 9시 전에는 어제 날짜가 나온다
export const todayKST = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date())

// DB time '19:00:00' → '19:00'
export const hhmm = (time: string) => time.slice(0, 5)

// '2026-10-05' → '10/5'
export const md = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`
