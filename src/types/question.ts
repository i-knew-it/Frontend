import type { ConceptTag, LevelType } from '@/types/study'

// GET /questions/today 응답 (백엔드 QuestionResponse)
export interface TodayQuestion {
  id: string
  content: string
  conceptTag: ConceptTag
  difficulty: LevelType
  // 사용자 타임존 기준 날짜 "2026-11-30"
  assignedDate: string
}
