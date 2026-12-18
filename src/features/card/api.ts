import { apiClient } from '@/api/client'
import type { CardListResponse, ReviewStatus, StudyCard } from '@/features/card/types'
import type { ConceptTag } from '@/features/study/types'

// 한 페이지에 받을 개수 (서버 허용 범위 1~50)
export const CARD_PAGE_SIZE = 20

// 스터디 카드 목록 (다음 페이지는 이전 응답의 nextCursor를 cursor로 보냄)
// 400 VALIDATION_ERROR: 지원하지 않는 분야, 잘못된 cursor·limit
export const getCards = async (
  { conceptTag, cursor }: { conceptTag?: ConceptTag; cursor?: string },
  signal?: AbortSignal,
): Promise<CardListResponse> => {
  const res = await apiClient.get<CardListResponse>('/cards', {
    // 값이 없는 항목(undefined)은 axios가 주소에 넣지 않음
    params: { conceptTag, cursor, limit: CARD_PAGE_SIZE },
    signal,
  })
  return res.data
}

// 카드 상태 변경 (바뀐 카드를 돌려줌)
// 400 VALIDATION_ERROR: 허용되지 않는 status / 403 FORBIDDEN: 남의 카드이거나 없는 카드
export const changeCardStatus = async (cardId: string, status: ReviewStatus): Promise<StudyCard> => {
  const res = await apiClient.patch<StudyCard>(`/cards/${encodeURIComponent(cardId)}/status`, { status })
  return res.data
}
