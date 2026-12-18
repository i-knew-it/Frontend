import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/authStore'
import { getCalendar, getHistory } from '@/features/history/api'
import type { ConceptTag } from '@/features/study/types'

// 사용자 ID를 키에 넣어, 다른 계정의 기록이 섞이지 않게 함
// 학습을 완료하면 바뀌므로 'history'로 시작하는 키 전체를 한 번에 새로 받을 수 있게 묶음
export const HISTORY_KEY = ['history']

// 한 달치 학습 완료 날짜
export const useCalendar = (month: string) => {
  const userId = useAuthStore((state) => state.user?.id)

  return useQuery({
    queryKey: [...HISTORY_KEY, 'calendar', month, userId],
    queryFn: ({ signal }) => getCalendar(month, signal),
    enabled: !!userId,
  })
}

// 학습 기록 목록 ("더 보기"를 누를 때마다 다음 페이지를 이어 붙임)
// 분야를 바꾸면 키가 달라져 처음 페이지부터 새로 받음
export const useHistoryList = (conceptTag: ConceptTag | undefined) => {
  const userId = useAuthStore((state) => state.user?.id)

  return useInfiniteQuery({
    queryKey: [...HISTORY_KEY, 'list', conceptTag ?? 'ALL', userId],
    queryFn: ({ pageParam, signal }) => getHistory({ conceptTag, cursor: pageParam }, signal),
    // 첫 페이지는 cursor 없이
    initialPageParam: undefined as string | undefined,
    // 마지막 페이지면 null → undefined로 바꿔 "더 없음"을 알림
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: !!userId,
  })
}
