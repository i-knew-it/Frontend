import { useQuery } from '@tanstack/react-query'
import { getTodayQuestion } from '@/api/question'
import { useAuthStore } from '@/stores/authStore'

// 홈 카드와 질문 화면이 같은 데이터를 공유 (한 번 받으면 화면을 옮겨도 다시 부르지 않음)
// 사용자 ID를 키에 넣어서, 다른 계정으로 로그인하면 이전 사람의 질문이 보이지 않게 함
export const useTodayQuestion = () => {
  const userId = useAuthStore((state) => state.user?.id)

  return useQuery({
    queryKey: ['questions', 'today', userId],
    queryFn: getTodayQuestion,
    enabled: !!userId,
    // 하루 동안 바뀌지 않는 질문이라 자주 다시 받을 필요 없음
    staleTime: 5 * 60 * 1000,
  })
}
