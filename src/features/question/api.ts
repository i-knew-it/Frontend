import { apiClient } from '@/api/client'
import type { TodayQuestion } from '@/features/question/types'

// 같은 날에는 몇 번을 불러도 같은 질문
// 403 ONBOARDING_REQUIRED: 온보딩 미완료, 503 NO_QUESTIONS_AVAILABLE: 출제할 질문 없음
// signal: React Query가 요청을 취소할 때 실제 HTTP 요청도 끊기 위해 받음
export const getTodayQuestion = async (signal?: AbortSignal): Promise<TodayQuestion> => {
  const res = await apiClient.get<TodayQuestion>('/questions/today', { signal })
  return res.data
}
