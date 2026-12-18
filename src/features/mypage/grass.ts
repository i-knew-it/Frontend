// 잔디 계산 도우미. 날짜는 "YYYY-MM-DD" 문자열로만 다룸
// (Date를 기기 시간대로 만들면 하루씩 밀릴 수 있어서, 계산할 때만 UTC 기준으로 바꿈)

const DAY_MS = 24 * 60 * 60 * 1000

const toUtc = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

const fromUtc = (time: number) => new Date(time).toISOString().slice(0, 10)

// 잔디 한 칸. 기간 밖(첫 주의 앞, 마지막 주의 뒤)은 null
export type GrassCell = { date: string; answerId?: string } | null

// from~to를 일요일에 시작하는 주 단위로 나눔 → 주마다 7칸(일~토)
export const buildGrassWeeks = (from: string, to: string, answerIdByDate: Map<string, string>): GrassCell[][] => {
  const start = toUtc(from)
  const end = toUtc(to)
  // 첫 주의 일요일부터 시작
  const firstSunday = start - new Date(start).getUTCDay() * DAY_MS

  const weeks: GrassCell[][] = []
  for (let weekStart = firstSunday; weekStart <= end; weekStart += 7 * DAY_MS) {
    const week: GrassCell[] = []
    for (let i = 0; i < 7; i++) {
      const time = weekStart + i * DAY_MS
      if (time < start || time > end) {
        week.push(null)
      } else {
        const date = fromUtc(time)
        week.push({ date, answerId: answerIdByDate.get(date) })
      }
    }
    weeks.push(week)
  }
  return weeks
}

// 주 위에 붙일 달 이름: 그 주에 1일이 들어 있으면 "12월"
export const getMonthLabel = (week: GrassCell[]): string | null => {
  const first = week.find((cell) => cell?.date.endsWith('-01'))
  return first ? `${Number(first.date.slice(5, 7))}월` : null
}

// "2026-12-10" → "2026년 12월 10일"
export const formatDate = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return `${y}년 ${m}월 ${d}일`
}
