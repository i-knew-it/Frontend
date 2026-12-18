import { type InfiniteData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/authStore'
import { changeCardStatus, getCards } from '@/features/card/api'
import type { CardListResponse, ReviewStatus, StudyCard } from '@/features/card/types'
import type { ConceptTag } from '@/features/study/types'

// 사용자 ID를 키에 넣어, 다른 계정의 카드가 섞이지 않게 함
export const CARDS_KEY = ['cards']

const listKey = (conceptTag: ConceptTag | undefined, userId: string | undefined) => [
  ...CARDS_KEY,
  'list',
  conceptTag ?? 'ALL',
  userId,
]

// 카드 목록 (끝에 가까워지면 다음 페이지를 이어 붙임)
// 분야를 바꾸면 키가 달라져 처음 페이지부터 새로 받음
export const useCardList = (conceptTag: ConceptTag | undefined) => {
  const userId = useAuthStore((state) => state.user?.id)

  return useInfiniteQuery({
    queryKey: listKey(conceptTag, userId),
    queryFn: ({ pageParam, signal }) => getCards({ conceptTag, cursor: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: !!userId,
  })
}

// 카드 상태 변경
// 받은 카드를 받아 둔 목록에서 그 자리 그대로 바꿈 (보고 있는 카드가 갑자기 다른 위치로 가지 않게)
// 서버 순서(다시 보기가 맨 앞 등)는 다음에 목록을 새로 받을 때 반영됨
export const useChangeCardStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    // userId는 요청할 때의 값을 함께 넘김 (응답이 늦게 와도 그때 계정의 목록에만 반영)
    mutationFn: ({ cardId, status }: { cardId: string; status: ReviewStatus; userId: string }) =>
      changeCardStatus(cardId, status),
    onSuccess: async (updated, { userId }) => {
      const userLists = {
        queryKey: [...CARDS_KEY, 'list'],
        predicate: (query: { queryKey: readonly unknown[] }) => query.queryKey.at(-1) === userId,
      }
      // 다음 페이지를 받는 중이면 먼저 취소함
      // (그 요청이 늦게 끝나면 바꾸기 전 상태로 목록 전체를 덮어씀. 취소된 페이지는 화면이 다시 요청함)
      await queryClient.cancelQueries(userLists)

      const replace = (data: InfiniteData<CardListResponse> | undefined) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.map((card: StudyCard) => (card.cardId === updated.cardId ? updated : card)),
          })),
        }
      // 분야 필터별 목록이 여러 개일 수 있어서, 이 계정의 카드 목록 전부에서 바꿈
      queryClient.setQueriesData<InfiniteData<CardListResponse>>(userLists, replace)
      // 순서가 바뀌었을 수 있으니 오래된 것으로 표시만 함 (지금 바로 다시 받으면 보던 순서가 흔들림)
      void queryClient.invalidateQueries({ queryKey: [...CARDS_KEY, 'list'], refetchType: 'none' })
      // 위에서 함께 취소된 "아직 데이터가 없는" 목록은 다시 받음
      // (요청 중에 다른 분야로 바꿨다면 그 분야의 첫 조회도 취소돼서, 다시 받지 않으면 계속 비어 있음)
      // 이미 받은 목록은 건드리지 않아 보던 순서가 유지됨
      void queryClient.refetchQueries({
        queryKey: [...CARDS_KEY, 'list'],
        type: 'active',
        predicate: (query) => query.queryKey.at(-1) === userId && query.state.data === undefined,
      })
    },
  })
}
