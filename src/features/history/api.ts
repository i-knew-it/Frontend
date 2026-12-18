import { apiClient } from '@/api/client'
import type { CalendarResponse, HistoryListResponse } from '@/features/history/types'
import type { ConceptTag } from '@/features/study/types'

// 한 페이지에 받을 개수 (서버 허용 범위 1~50)
export const HISTORY_PAGE_SIZE = 20

// 그달에 학습을 완료한 날짜 목록 (month: "YYYY-MM")
// 400 VALIDATION_ERROR: month 형식이 틀림
export const getCalendar = async (month: string, signal?: AbortSignal): Promise<CalendarResponse> => {
  const res = await apiClient.get<CalendarResponse>('/history/calendar', { params: { month }, signal })
  return res.data
}

// 제출한 답변 목록 (최신순, 학습 완료 여부와 상관없이 모두)
// 다음 페이지는 이전 응답의 nextCursor를 cursor로 보냄 (키셋 방식이라 중간에 답변이 생겨도 겹치거나 빠지지 않음)
// 400 VALIDATION_ERROR: 지원하지 않는 분야, 잘못된 cursor·limit
export const getHistory = async (
  { conceptTag, cursor }: { conceptTag?: ConceptTag; cursor?: string },
  signal?: AbortSignal,
): Promise<HistoryListResponse> => {
  const res = await apiClient.get<HistoryListResponse>('/history', {
    // 값이 없는 항목(undefined)은 axios가 주소에 넣지 않음
    params: { conceptTag, cursor, limit: HISTORY_PAGE_SIZE },
    signal,
  })
  return res.data
}
