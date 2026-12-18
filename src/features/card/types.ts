import type { Judgment } from '@/features/answer/types'
import type { ConceptTag, LevelType } from '@/features/study/types'

// 카드 표시 상태 (백엔드 ReviewStatus)
// - DEFAULT: 표시 없음
// - REVIEW_AGAIN: 다시 보기 (목록 맨 앞)
// - UNDERSTOOD: 이해했어요 (목록 맨 뒤)
export type ReviewStatus = 'DEFAULT' | 'REVIEW_AGAIN' | 'UNDERSTOOD'

// 카드 뒷면의 피드백 한 줄 (백엔드 CardFeedback)
export interface CardFeedback {
  // correct에는 CORRECT, mistakes에는 MISSING·WRONG만 옴
  judgment: Judgment
  // 답변에서 해당하는 부분 (MISSING은 답변에 없어서 null)
  targetText: string | null
  reason: string
}

// 스터디 카드 1장 = 학습을 완료한 오늘의 질문 1개 (백엔드 CardResponse)
// 같은 질문을 다시 풀면 같은 카드가 최신 답변으로 바뀜
export interface StudyCard {
  cardId: string
  questionId: string
  // 그 질문을 마지막으로 푼 답변 (그날 노트를 열 때 씀)
  answerId: string
  conceptTag: ConceptTag
  difficulty: LevelType
  // 앞면: 질문 원문
  question: string
  // "2026-12-10"
  answeredDate: string
  reviewStatus: ReviewStatus
  // 빠뜨리거나 틀린 부분이 있었는지
  hasMistakes: boolean
  lastStudiedAt: string
  // 뒷면: 채점 기준의 핵심 답변
  keyPoints: string[]
  // 뒷면: 마지막으로 풀었을 때 맞게 설명한 부분 / 빠뜨리거나 틀린 부분
  correct: CardFeedback[]
  mistakes: CardFeedback[]
}

// GET /cards 응답 한 페이지 (백엔드 CardListResponse)
export interface CardListResponse {
  // 다시 보기 → 빠뜨림·오류 있음 → 다 맞음 → 이해했어요 순, 같은 묶음은 최근 학습 순
  items: StudyCard[]
  // 다음 페이지를 받을 때 cursor로 그대로 보냄. 마지막 페이지면 null
  nextCursor: string | null
}
