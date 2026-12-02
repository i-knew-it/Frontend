import { apiClient } from '@/api/client'
import type { AnswerRequest, AnswerResponse } from '@/types/answer'

// 답변 저장 후 AI 분석 시작 (분석은 서버에서 따로 진행)
// 400 ANSWER_TOO_SHORT: 공백 제외 10자 미만, 400 VALIDATION_ERROR: 500자 초과 등
// 403 FORBIDDEN: 오늘 배정된 질문이 아님, 409 ALREADY_ANSWERED_TODAY: 오늘 이미 제출
export const submitAnswer = async (body: AnswerRequest): Promise<AnswerResponse> => {
  const res = await apiClient.post<AnswerResponse>('/answers', body)
  return res.data
}
