import type { Streak } from '@/features/auth/types'

// 백엔드 FeedbackStatus: AI 피드백 생성 상태 (학습 완료 여부와는 별개)
// PENDING: 분석 중 / COMPLETED: 피드백 생성 완료 / FAILED: 분석 실패 (답변은 남아 있고 다시 시도 가능)
export type FeedbackStatus = 'PENDING' | 'COMPLETED' | 'FAILED'

// AI 분석이 실패한 원인 (백엔드 FeedbackFailureReason)
export type FeedbackErrorCode = 'AI_UNAVAILABLE' | 'AI_RESPONSE_INVALID' | 'ANALYSIS_INTERRUPTED' | 'INTERNAL_ERROR'

// 백엔드 Judgment: 피드백 항목의 판정
// CORRECT: 맞게 설명함 / MISSING: 빠뜨림 / WRONG: 개념 오류 / UNCERTAIN: 판단 보류
export type Judgment = 'CORRECT' | 'MISSING' | 'WRONG' | 'UNCERTAIN'

// POST /answers 요청 (백엔드 AnswerRequest)
export interface AnswerRequest {
  questionId: string
  content: string
}

// PUT /answers/:answerId 요청 (백엔드 AnswerEditRequest). 응답은 FeedbackResponse
export interface AnswerEditRequest {
  content: string
}

// POST /answers 응답 (202). 제출 직후에는 항상 PENDING
export interface AnswerResponse {
  answerId: string
  feedbackStatus: FeedbackStatus
}

// 백엔드 AnswerStatus: 학습 진행 상태 (피드백 생성 상태 FeedbackStatus와는 별개)
export type AnswerStatus = 'SUBMITTED' | 'FEEDBACK_READY' | 'COMPLETED'

// POST /answers/:answerId/complete 응답
export interface CompleteResponse {
  answerId: string
  status: AnswerStatus
  streak: Streak
}

// 피드백 항목 하나 (백엔드 FeedbackResponse.Item)
export interface FeedbackItem {
  id: string
  judgment: Judgment
  // 답변 중 해당 부분. CORRECT·WRONG에만 있고 MISSING·UNCERTAIN은 null
  targetText: string | null
  // 판정 이유 한 줄
  reason: string
}

// GET /answers/:answerId/feedback, POST /answers/:answerId/feedback/retry 응답
export interface FeedbackResponse {
  answerId: string
  feedbackStatus: FeedbackStatus
  // 제출한 답변 원문 (앞뒤 공백은 제출 때 잘림)
  content: string
  // 앞으로 더 다시 시도할 수 있는 횟수 (서버가 정한 한도. 화면에서는 따로 막지 않음)
  remainingRetries: number
  // 이 답변의 학습을 이미 완료했는지
  learningCompleted: boolean
  // FAILED일 때만 값이 있음 (그 외는 null)
  // 실패 원인 코드. 원인이 기록되지 않은 예전 실패는 null일 수 있음
  errorCode: FeedbackErrorCode | null
  // 사용자에게 그대로 보여 줄 실패 문구 (예전 실패도 일반 문구가 들어 있음)
  errorMessage: string | null
  // COMPLETED일 때만 채워짐 (PENDING·FAILED는 빈 배열)
  items: FeedbackItem[]
}
