import ErrorRetry from '@/components/common/ErrorRetry'
import { useMe } from '@/features/auth/hooks/useMe'

// 연속 학습일 카드 (GET /users/me의 streak)
// current는 마지막 학습일이 오늘이나 어제일 때만 값이 있고, 하루 넘게 쉬었으면 서버가 0으로 내려 줌
const StreakCard = () => {
  const { data: me, isPending, isError, error, refetch } = useMe()
  const streak = me?.streak

  return (
    <section className="rounded-3xl bg-muted p-5" aria-labelledby="streak-title">
      <h2 id="streak-title" className="text-sm font-medium text-muted-foreground">
        연속 학습
      </h2>

      {isPending && <div className="mt-3 h-8 w-20 animate-pulse rounded-full bg-background" aria-label="불러오는 중" />}

      {isError && (
        <div className="mt-3">
          <ErrorRetry error={error} onRetry={() => void refetch()} />
        </div>
      )}

      {streak && (
        <>
          <p className="mt-2 text-2xl font-semibold">{streak.current}일</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {streak.learnedToday
              ? '오늘 학습을 마쳤어요.'
              : streak.current > 0
                ? '오늘 학습하면 연속 기록이 이어져요.'
                : '오늘 학습하면 연속 기록이 시작돼요.'}
            {streak.longest > 0 && ` 최장 ${streak.longest}일`}
          </p>
        </>
      )}
    </section>
  )
}

export default StreakCard
