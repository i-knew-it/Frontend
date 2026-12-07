// 연속 학습일 카드 (자리만)
// 백엔드에 스트릭 조회 API가 아직 없어서 값 없이 틀만 둠 → API가 생기면 연결
const StreakCard = () => {
  return (
    <section className="rounded-3xl bg-muted p-5" aria-labelledby="streak-title">
      <h2 id="streak-title" className="text-sm font-medium text-muted-foreground">
        연속 학습
      </h2>
      <p className="mt-2 text-2xl font-semibold">- 일</p>
      <p className="mt-1 text-xs text-muted-foreground">연속 학습 기록은 곧 보여 드릴게요.</p>
    </section>
  )
}

export default StreakCard
