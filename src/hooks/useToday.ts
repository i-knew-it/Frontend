import { useEffect, useState } from 'react'

// 주어진 타임존 기준 오늘 날짜 "2026-11-30" (en-CA 형식이 YYYY-MM-DD)
const formatToday = (timeZone?: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())

// 오늘 날짜. 화면을 켜 둔 채 자정이 지나도 1분 안에 바뀜
export const useToday = (timeZone?: string): string => {
  const [today, setToday] = useState(() => formatToday(timeZone))

  useEffect(() => {
    const id = setInterval(() => setToday(formatToday(timeZone)), 60 * 1000)
    return () => clearInterval(id)
  }, [timeZone])

  return today
}
