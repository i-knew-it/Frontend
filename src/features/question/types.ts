import type { FeedbackStatus } from '@/features/answer/types'
import type { ConceptTag, LevelType } from '@/features/study/types'

// GET /questions/today 응답 (백엔드 QuestionResponse)
export interface TodayQuestion {
  id: string
  content: string
  conceptTag: ConceptTag
  difficulty: LevelType
  // 사용자 타임존 기준 날짜 "2026-11-30"
  assignedDate: string
  // 오늘 이미 답변했는지. 답변 전에는 answerId·feedbackStatus가 null
  answered: boolean
  answerId: string | null
  feedbackStatus: FeedbackStatus | null
  // 오늘 답변의 학습을 완료했는지
  learningCompleted: boolean
}
