import { useQuery } from '@tanstack/react-query'
import { getTodayQuestion } from '@/features/question/api'
import { useToday } from '@/features/question/hooks/useToday'
import { todayQuestionKey } from '@/features/question/queryKeys'
import { useAuthStore } from '@/features/auth/authStore'

// 홈 카드와 질문 화면이 같은 데이터를 공유 (한 번 받으면 화면을 옮겨도 다시 부르지 않음)
// - 사용자 ID를 키에 넣어, 다른 계정의 질문이 섞이지 않게 함
// - 오늘 날짜를 키에 넣어, 자정이 지나면 새 질문을 받게 함
//   (서버는 사용자 타임존 기준으로 "오늘"을 정하므로 같은 타임존으로 계산.
//    로그인 응답에는 타임존이 없어서 그때는 브라우저 타임존을 씀. 온보딩 때 보낸 값과 같음)
export const useTodayQuestion = () => {
  const userId = useAuthStore((state) => state.user?.id)
  const timezone = useAuthStore((state) => state.user?.timezone)
  const today = useToday(timezone)

  return useQuery({
    queryKey: todayQuestionKey(userId, today),
    queryFn: ({ signal }) => getTodayQuestion(signal),
    enabled: !!userId,
    // 같은 날 안에서는 바뀌지 않는 질문이라 자주 다시 받을 필요 없음
    staleTime: 5 * 60 * 1000,
  })
}
