// 백엔드 FeedbackStatus: AI 피드백 생성 상태
export type FeedbackStatus = 'PENDING' | 'COMPLETED' | 'FAILED'

// POST /answers 요청 (백엔드 AnswerRequest)
export interface AnswerRequest {
  questionId: string
  content: string
}

// POST /answers 응답 (202). 제출 직후에는 항상 PENDING
export interface AnswerResponse {
  answerId: string
  feedbackStatus: FeedbackStatus
}

// 답변 제출 후 피드백 화면으로 넘기는 값 (피드백 조회 API가 생기기 전까지 내 답변을 바로 보여주는 용도)
// 브라우저 방문 기록에 남는 값이라, 같은 탭에서 다른 계정이 뒤로 가기로 들어와도 보이지 않도록 주인을 함께 저장
export interface SubmittedAnswerState {
  content: string
  userId: string
}
