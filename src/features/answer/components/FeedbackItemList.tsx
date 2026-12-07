import { JUDGMENT_LABELS, JUDGMENT_ORDER, JUDGMENT_STYLES } from '@/features/answer/constants'
import type { FeedbackItem } from '@/features/answer/types'
import { cn } from 'cn'

interface FeedbackItemListProps {
  items: FeedbackItem[]
}

// 판정별 피드백 목록: 판정 이름 + (해당 부분) + 판정 이유 한 줄
// 맞게 설명함 → 빠뜨림 → 개념 오류 → 판단 보류 순서, 같은 판정 안에서는 서버가 준 순서
const FeedbackItemList = ({ items }: FeedbackItemListProps) => {
  const sorted = [...items].sort((a, b) => JUDGMENT_ORDER.indexOf(a.judgment) - JUDGMENT_ORDER.indexOf(b.judgment))

  return (
    <div className="grid gap-3">
      <p className="font-medium">답변을 분석했어요</p>

      {sorted.length === 0 ? (
        <p className="text-muted-foreground">표시할 피드백이 없어요.</p>
      ) : (
        <ul className="grid gap-2">
          {sorted.map((item) => (
            <li key={item.id} className="rounded-2xl bg-background p-3">
              <span
                className={cn(
                  'inline-block rounded-full px-2.5 py-1 text-xs font-medium',
                  JUDGMENT_STYLES[item.judgment].badge,
                )}
              >
                {JUDGMENT_LABELS[item.judgment]}
              </span>
              {item.targetText && (
                <p className="mt-2 border-l-2 border-border pl-3 text-muted-foreground">{item.targetText}</p>
              )}
              <p className="mt-2">{item.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default FeedbackItemList
