import { JUDGMENT_LABELS, JUDGMENT_STYLES } from '@/features/answer/constants'
import type { FeedbackItem } from '@/features/answer/types'
import { splitAnswerByFeedback } from '@/features/answer/highlight'
import { cn } from 'cn'

interface HighlightedAnswerProps {
  content: string
  // 분석 전·실패 시에는 빈 배열 (하이라이트 없이 원문만)
  items: FeedbackItem[]
}

// 내 답변 원문. 판정을 받은 부분은 판정별 색으로 하이라이트
const HighlightedAnswer = ({ content, items }: HighlightedAnswerProps) => {
  const segments = splitAnswerByFeedback(content, items)

  return (
    <p className="whitespace-pre-wrap">
      {segments.map((segment, index) =>
        segment.item ? (
          <mark key={index} className={cn('rounded px-0.5 py-0.5', JUDGMENT_STYLES[segment.item.judgment].highlight)}>
            {/* 색을 볼 수 없는 경우에도 판정을 알 수 있게 */}
            <span className="sr-only">[{JUDGMENT_LABELS[segment.item.judgment]}] </span>
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </p>
  )
}

export default HighlightedAnswer
