import { Link } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import { buildGrassWeeks, formatDate, getMonthLabel } from '@/features/mypage/grass'
import { useGrass } from '@/features/mypage/hooks/useMyPage'

// 왼쪽에 보여 줄 요일 (한 줄 걸러 표시)
const WEEKDAY_LABELS = ['', '월', '', '수', '', '금', '']

// 처음 그려질 때 가장 최근(오른쪽 끝)이 보이게 함 (휴대폰 화면에는 1년이 다 들어가지 않음)
// effect 대신 ref 콜백을 써서, 스크롤 영역이 새로 생길 때마다 실행되게 함
// (같은 데이터를 다시 받으면 TanStack Query가 이전 객체를 재사용해서, data에 걸린 effect는 다시 돌지 않음)
const scrollToLatest = (el: HTMLDivElement | null) => {
  if (el) el.scrollLeft = el.scrollWidth
}

// 잔디: 최근 1년 중 학습을 완료한 날을 칸으로 표시. 칠해진 칸을 누르면 그날의 학습 노트로 이동
const GrassChart = () => {
  const { data, isPending, isError, error, refetch } = useGrass()

  if (isPending) return <div className="h-28 animate-pulse rounded-2xl bg-muted" aria-label="불러오는 중" />
  // 받아 둔 잔디가 있으면 다시 받다가 실패해도 그대로 보여 줌 (오류는 받은 적이 없을 때만)
  if (isError && !data) return <ErrorRetry error={error} onRetry={() => void refetch()} />

  const answerIdByDate = new Map(data.days.map((day) => [day.date, day.answerId]))
  const weeks = buildGrassWeeks(data.from, data.to, answerIdByDate)

  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">최근 1년 동안 {data.days.length}일 학습했어요.</p>

      <div ref={scrollToLatest} className="overflow-x-auto pb-2">
        <div className="flex w-max gap-[3px]">
          {/* 요일 이름 */}
          <div className="mr-1 grid grid-rows-[auto_repeat(7,0.75rem)] gap-[3px] text-[10px] leading-3 text-muted-foreground">
            <span className="h-3" />
            {WEEKDAY_LABELS.map((label, i) => (
              <span key={i}>{label}</span>
            ))}
          </div>

          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="grid grid-rows-[auto_repeat(7,0.75rem)] gap-[3px]">
              <span className="h-3 text-[10px] leading-3 whitespace-nowrap text-muted-foreground">
                {getMonthLabel(week)}
              </span>
              {week.map((cell, dayIndex) => {
                if (!cell) return <span key={dayIndex} className="size-3" aria-hidden="true" />
                if (!cell.answerId) {
                  // 학습 안 한 날은 낭독하지 않음 (1년 치 365칸을 모두 읽게 되므로)
                  return (
                    <span
                      key={dayIndex}
                      className="size-3 rounded-[3px] bg-muted"
                      title={formatDate(cell.date)}
                      aria-hidden="true"
                    />
                  )
                }
                // 학습한 날만 링크라서, 화면 낭독기로는 학습한 날 목록처럼 들림
                return (
                  <Link
                    key={dayIndex}
                    to={`/notes/${cell.answerId}`}
                    className="size-3 rounded-[3px] bg-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    title={`${formatDate(cell.date)} 학습`}
                    aria-label={`${formatDate(cell.date)} 학습 노트 보기`}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="size-3 rounded-[3px] bg-muted" aria-hidden="true" /> 학습 안 함
        <span className="ml-2 size-3 rounded-[3px] bg-primary" aria-hidden="true" /> 학습 완료 (누르면 그날 노트)
      </p>
    </div>
  )
}

export default GrassChart
