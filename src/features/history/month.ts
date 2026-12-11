// 달("YYYY-MM") 계산 도우미
// new Date("2026-12")처럼 문자열을 바로 넣으면 UTC로 해석돼 시간대에 따라 날짜가 밀릴 수 있어서, 숫자로 나눠 계산함

const pad = (n: number) => String(n).padStart(2, '0')

// "오늘"과 "이번 달"은 기기 시간대가 아니라 계정 시간대 기준이어야 서버의 답변 날짜와 맞음
// (서울은 12일인데 기기가 LA 시간이면 11일로 계산되는 문제) → 화면에서 useToday(계정 시간대)로 받아 씀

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
