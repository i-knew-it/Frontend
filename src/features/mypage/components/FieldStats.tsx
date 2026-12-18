import { Link } from 'react-router-dom'
import { CONCEPT_TAG_LABELS } from '@/features/study/constants'
import type { FieldStat } from '@/features/mypage/types'
import type { ConceptTag } from '@/features/study/types'

interface FieldStatsProps {
  fields: FieldStat[]
  weakFields: ConceptTag[]
}

// 분야별 성취도: 학습 횟수와 정답률 막대. 약한 분야는 표시하고 스터디 카드로 바로 복습하게 함
const FieldStats = ({ fields, weakFields }: FieldStatsProps) => {
  const weak = new Set(weakFields)

  return (
    <div className="grid gap-5">
      {weakFields.length > 0 && (
        <div className="grid gap-2 rounded-2xl bg-muted p-4">
          <p className="text-sm font-medium">약한 분야</p>
          <p className="text-xs text-muted-foreground">3번 이상 학습한 분야 중 정답률이 낮은 순이에요.</p>
          <div className="flex flex-wrap gap-2">
            {weakFields.map((tag) => (
              <Link
                key={tag}
                to={`/cards?tag=${tag}`}
                className="rounded-full border border-border bg-background px-3 py-1 text-sm hover:bg-muted"
              >
                {CONCEPT_TAG_LABELS[tag]} 카드 복습하기 →
              </Link>
            ))}
          </div>
        </div>
      )}

      {fields.length === 0 ? (
        <p className="text-sm text-muted-foreground">아직 학습한 분야가 없어요.</p>
      ) : (
        <ul className="grid gap-4">
          {fields.map((field) => {
            const percent = field.accuracy === null ? null : Math.round(field.accuracy * 100)
            return (
              <li key={field.conceptTag} className="grid gap-1.5">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">
                    {CONCEPT_TAG_LABELS[field.conceptTag]}
                    {weak.has(field.conceptTag) && (
                      <span className="ml-2 text-xs font-normal text-destructive">약한 분야</span>
                    )}
                  </span>
                  <span className="text-muted-foreground">
                    학습 {field.learnedCount}회 · {percent === null ? '판정 없음' : `정답률 ${percent}%`}
                  </span>
                </div>
                {/* 정답률 막대. 숫자는 위 글자로 읽히므로 막대는 낭독하지 않음 */}
                <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${percent ?? 0}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default FieldStats
