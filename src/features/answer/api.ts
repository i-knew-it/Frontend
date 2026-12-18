import { apiClient } from '@/api/client'
import type {
  AnswerEditRequest,
  AnswerRequest,
  AnswerResponse,
  CompleteResponse,
  FeedbackResponse,
} from '@/features/answer/types'

// 답변 저장 후 AI 분석 시작 (분석은 서버에서 따로 진행)
// 400 ANSWER_TOO_SHORT: 공백 제외 10자 미만, 400 VALIDATION_ERROR: 500자 초과 등
// 403 FORBIDDEN: 오늘 배정된 질문이 아님, 409 ALREADY_ANSWERED_TODAY: 오늘 이미 제출
export const submitAnswer = async (body: AnswerRequest): Promise<AnswerResponse> => {
  const res = await apiClient.post<AnswerResponse>('/answers', body)
  return res.data
}

// 답변 수정 후 AI 분석을 처음부터 다시 시작 (202, 응답 시점에는 PENDING이고 items는 빈 배열)
// 학습을 완료하기 전의 답변만 고칠 수 있고, 이 답변에 이어 온 AI 채팅은 서버에서 지워짐
// 400 ANSWER_TOO_SHORT: 공백 제외 10자 미만, 400 VALIDATION_ERROR: 500자 초과 등
// 403 FORBIDDEN: 내 답변이 아니거나 없는 답변, 409 ANSWER_ALREADY_COMPLETED: 학습을 이미 완료함
export const editAnswer = async (answerId: string, body: AnswerEditRequest): Promise<FeedbackResponse> => {
  const res = await apiClient.put<FeedbackResponse>(`/answers/${encodeURIComponent(answerId)}`, body)
  return res.data
}

// AI 피드백 상태와 판정 항목 조회 (분석이 끝날 때까지 주기적으로 부름)
// 403 FORBIDDEN: 내 답변이 아니거나 없는 답변
export const getFeedback = async (answerId: string, signal?: AbortSignal): Promise<FeedbackResponse> => {
  const res = await apiClient.get<FeedbackResponse>(`/answers/${encodeURIComponent(answerId)}/feedback`, {
    signal,
  })
  return res.data
}

// 분석에 실패(FAILED)한 답변을 다시 분석 (202, 응답 시점에는 PENDING)
// 409 FEEDBACK_NOT_RETRYABLE: FAILED가 아님, 409 FEEDBACK_RETRY_LIMIT_EXCEEDED: 3회 모두 사용
export const retryFeedback = async (answerId: string): Promise<FeedbackResponse> => {
  const res = await apiClient.post<FeedbackResponse>(`/answers/${encodeURIComponent(answerId)}/feedback/retry`)
  return res.data
}

// 학습 완료 (피드백을 받은 답변만 가능). 이미 완료한 답변을 다시 보내도 에러 없이 같은 응답
// 409 FEEDBACK_NOT_READY: AI 피드백이 아직 COMPLETED가 아님
export const completeAnswer = async (answerId: string): Promise<CompleteResponse> => {
  const res = await apiClient.post<CompleteResponse>(`/answers/${encodeURIComponent(answerId)}/complete`)
  return res.data
}
