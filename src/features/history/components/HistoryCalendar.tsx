import { Link } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import { Button } from '@/components/ui/button'
import { useCalendar } from '@/features/history/hooks/useHistory'
import { addMonths, formatMonth, getCalendarCells } from '@/features/history/month'
import { cn } from 'cn'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

interface HistoryCalendarProps {
  // 보고 있는 달 ("YYYY-MM")
  month: string
  // 계정 시간대 기준 오늘 ("YYYY-MM-DD")
  today: string
  onMonthChange: (month: string) => void
}

// 월별 달력: 학습을 완료한 날에 점을 찍고, 누르면 그날의 학습 노트로 이동
const HistoryCalendar = ({ month, today, onMonthChange }: HistoryCalendarProps) => {
  const { data, isPending, isError, error, refetch } = useCalendar(month)

  // 날짜 → 그날 답변 ID (완료한 날만 들어 있음)
  const answerIdByDate = new Map(data?.days.map((day) => [day.date, day.answerId]))
  // 아직 오지 않은 달로는 넘어가지 않게 함 (기록이 있을 수 없음)
  const isCurrentMonth = month >= today.slice(0, 7)

  return (
    <section className="grid gap-4" aria-label="학습 캘린더">
      <div className="flex items-center justify-between">
        <Button type="button" variant="ghost" size="sm" onClick={() => onMonthChange(addMonths(month, -1))}>
          ← 이전 달
        </Button>
        <h2 className="font-semibold" aria-live="polite">
          {formatMonth(month)}
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isCurrentMonth}
          onClick={() => onMonthChange(addMonths(month, 1))}
        >
          다음 달 →
        </Button>
      </div>

      {isError && <ErrorRetry error={error} onRetry={() => void refetch()} />}

      <div className={cn('grid grid-cols-7 gap-1 text-center text-sm', isPending && 'opacity-50')}>
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} className="py-1 text-xs text-muted-foreground">
            {weekday}
          </span>
        ))}

        {getCalendarCells(month).map((date, index) => {
          // 1일 앞의 빈칸
          if (!date) return <span key={`blank-${index}`} />

          const day = Number(date.slice(8))
          const answerId = answerIdByDate.get(date)
          const isToday = date === today
          const cellClass = cn(
            'flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl',
            isToday && 'font-semibold ring-1 ring-ring',
          )

          // 학습을 완료한 날: 점 표시 + 누르면 노트로
          if (answerId) {
            return (
              <Link
                key={date}
                to={`/notes/${encodeURIComponent(answerId)}`}
                className={cn(cellClass, 'bg-muted hover:bg-accent')}
                aria-label={`${month.slice(5).replace(/^0/, '')}월 ${day}일 학습 노트 보기`}
              >
                {day}
                <span className="size-1.5 rounded-full bg-primary" aria-hidden />
              </Link>
            )
          }

          return (
            <span key={date} className={cn(cellClass, 'text-muted-foreground')}>
              {day}
              {/* 점이 있는 칸과 숫자 높이를 맞추기 위한 빈 자리 */}
              <span className="size-1.5" aria-hidden />
            </span>
          )
        })}
      </div>

      {data && data.days.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">이 달에는 학습을 완료한 날이 없어요.</p>
      )}
      {data && data.days.length > 0 && (
        <p className="text-center text-sm text-muted-foreground">
          이 달에 {data.days.length}일 학습했어요. 점이 있는 날을 누르면 학습 노트를 볼 수 있어요.
        </p>
      )}
    </section>
  )
}

export default HistoryCalendar
