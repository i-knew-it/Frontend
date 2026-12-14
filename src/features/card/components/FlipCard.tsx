import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { CardFeedback, StudyCard } from '@/features/card/types'
import QuestionMeta from '@/features/question/components/QuestionMeta'
import { formatDate } from '@/features/question/date'
import { cn } from 'cn'

const MISTAKE_LABELS: Partial<Record<CardFeedback['judgment'], string>> = {
  MISSING: '빠뜨림',
  WRONG: '틀림',
}

interface FlipCardProps {
  card: StudyCard
  // 스와이프 직후에 이어지는 클릭이면 true (넘기려던 것이지 뒤집으려던 게 아님)
  shouldIgnoreClick: () => boolean
}

const FeedbackList = ({ items }: { items: CardFeedback[] }) => (
  <ul className="grid gap-2">
    {items.map((item, index) => (
      <li key={index} className="grid gap-1 text-sm">
        {item.targetText && <p className="text-muted-foreground">“{item.targetText}”</p>}
        <p>
          {MISTAKE_LABELS[item.judgment] && (
            <span className="mr-1.5 rounded-full bg-background px-2 py-0.5 text-xs font-medium">
              {MISTAKE_LABELS[item.judgment]}
            </span>
          )}
          {item.reason}
        </p>
      </li>
    ))}
  </ul>
)

// 앞면(질문) ↔ 뒷면(핵심 답변·피드백)을 뒤집는 카드
// 카드가 바뀌면 부모가 key로 새로 만들어서 다시 앞면부터 보여 줌
//
// 뒤집기는 카드 아래의 진짜 <button>이 맡음
// (카드 전체를 role="button"으로 감싸면, 스크린 리더는 버튼 안의 질문·답변을 읽지 않고 버튼 이름만 읽음)
// 마우스·터치로는 카드를 눌러도 뒤집힘 (키보드와 스크린 리더는 아래 버튼으로 같은 동작을 함)
const FlipCard = ({ card, shouldIgnoreClick }: FlipCardProps) => {
  const [flipped, setFlipped] = useState(false)

  const flip = () => setFlipped((prev) => !prev)

  // 앞·뒷면을 같은 칸에 겹쳐 둬서, 카드 높이가 둘 중 긴 쪽에 맞춰짐
  const face = 'col-start-1 row-start-1 grid content-start gap-4 rounded-3xl p-6 backface-hidden'

  return (
    <div className="grid gap-3">
      {/* 3D로 보이도록 원근감을 줌 */}
      <div className="perspective-[1200px]">
        <div
          onClick={() => {
            if (!shouldIgnoreClick()) flip()
          }}
          className={cn(
            'grid cursor-pointer select-none transition-transform duration-500 transform-3d motion-reduce:transition-none',
            flipped && 'rotate-y-180',
          )}
        >
          {/* 앞면: 질문 */}
          <section className={cn(face, 'min-h-72 border bg-card')} aria-hidden={flipped}>
            <QuestionMeta conceptTag={card.conceptTag} difficulty={card.difficulty} />
            <p className="text-lg font-semibold leading-relaxed">{card.question}</p>
            <p className="mt-auto text-xs text-muted-foreground">{formatDate(card.answeredDate)} 학습</p>
          </section>

          {/* 뒷면: 미리 180도 돌려 두면, 카드 전체가 돌 때 정면으로 옴 */}
          <section className={cn(face, 'rotate-y-180 bg-muted')} aria-hidden={!flipped}>
            <div className="grid gap-2">
              <h2 className="text-sm font-semibold">핵심 답변</h2>
              <ul className="grid list-disc gap-1 pl-5 text-sm">
                {card.keyPoints.map((point, index) => (
                  <li key={index}>{point}</li>
                ))}
              </ul>
            </div>

            {card.mistakes.length > 0 ? (
              <div className="grid gap-2">
                <h2 className="text-sm font-semibold">빠뜨리거나 틀린 부분</h2>
                <FeedbackList items={card.mistakes} />
              </div>
            ) : (
              <p className="text-sm font-medium">마지막으로 풀었을 때 모두 맞게 설명했어요.</p>
            )}

            {card.correct.length > 0 && (
              <div className="grid gap-2">
                <h2 className="text-sm font-semibold">맞게 설명한 부분</h2>
                <FeedbackList items={card.correct} />
              </div>
            )}
          </section>
        </div>
      </div>

      {/* 보이지 않는 면은 aria-hidden이라, 누르고 나면 스크린 리더도 바뀐 면을 읽음 */}
      <Button type="button" variant="secondary" aria-pressed={flipped} onClick={flip}>
        {flipped ? '질문 다시 보기' : '답 확인하기'}
      </Button>
    </div>
  )
}

export default FlipCard
