// 달("YYYY-MM") 계산 도우미
// new Date("2026-12")처럼 문자열을 바로 넣으면 UTC로 해석돼 시간대에 따라 날짜가 밀릴 수 있어서, 숫자로 나눠 계산함

const pad = (n: number) => String(n).padStart(2, '0')

// 이 기기 기준 이번 달 ("2026-12")
export const currentMonth = (): string => {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
}

// 이 기기 기준 오늘 ("2026-12-11")
export const todayDate = (): string => {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

// "YYYY-MM" 형식이고 1~12월인지 (주소에 직접 입력한 값을 걸러냄)
export const isValidMonth = (value: string | null): value is string => {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) return false
  const month = Number(value.slice(5))
  return month >= 1 && month <= 12
}

// 몇 달 앞뒤로 이동 ("2026-12", 1 → "2027-01")
export const addMonths = (month: string, diff: number): string => {
  const [year, m] = month.split('-').map(Number)
  const date = new Date(year, m - 1 + diff, 1)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

// "2026-12" → "2026년 12월"
export const formatMonth = (month: string): string => {
  const [year, m] = month.split('-').map(Number)
  return `${year}년 ${m}월`
}

// 달력 칸 목록: 1일 앞의 빈칸(일요일 시작)은 null, 그 뒤로 "YYYY-MM-DD"
export const getCalendarCells = (month: string): (string | null)[] => {
  const [year, m] = month.split('-').map(Number)
  const firstWeekday = new Date(year, m - 1, 1).getDay()
  // 다음 달 0일 = 이번 달 마지막 날
  const lastDay = new Date(year, m, 0).getDate()
  const blanks = Array.from({ length: firstWeekday }, () => null)
  const days = Array.from({ length: lastDay }, (_, i) => `${month}-${pad(i + 1)}`)
  return [...blanks, ...days]
}
