import { CONCEPT_TAG_LABELS, LEVEL_LABELS } from '@/features/study/constants'
import type { ConceptTag, LevelType } from '@/features/study/types'

interface QuestionMetaProps {
  conceptTag: ConceptTag
  difficulty: LevelType
}

// 질문의 분야·난이도 표시
const QuestionMeta = ({ conceptTag, difficulty }: QuestionMetaProps) => {
  return (
    <div className="flex gap-1.5 text-xs font-medium">
      <span className="rounded-full bg-secondary px-2.5 py-1 text-secondary-foreground">
        {CONCEPT_TAG_LABELS[conceptTag]}
      </span>
      <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
        {LEVEL_LABELS[difficulty]}
      </span>
    </div>
  )
}

export default QuestionMeta
