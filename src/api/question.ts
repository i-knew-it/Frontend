import { apiClient } from '@/api/client'
import type { TodayQuestion } from '@/types/question'

// 같은 날에는 몇 번을 불러도 같은 질문
// 403 ONBOARDING_REQUIRED: 온보딩 미완료, 503 NO_QUESTIONS_AVAILABLE: 출제할 질문 없음
export const getTodayQuestion = async (): Promise<TodayQuestion> => {
  const res = await apiClient.get<TodayQuestion>('/questions/today')
  return res.data
}
