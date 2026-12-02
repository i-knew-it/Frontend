// "2026-11-30" → "11월 30일 월요일"
// new Date("2026-11-30")은 UTC 자정으로 해석돼 시간대에 따라 하루 밀릴 수 있어서, 날짜 부분을 직접 나눠 만듦
export const formatDate = (isoDate: string): string => {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }).format(
    new Date(year, month - 1, day),
  )
}
