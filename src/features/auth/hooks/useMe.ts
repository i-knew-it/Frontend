import { useQuery } from '@tanstack/react-query'
import { getMe } from '@/features/auth/api'
import { useAuthStore } from '@/features/auth/authStore'
import { useToday } from '@/features/question/hooks/useToday'

// 내 정보 캐시 키. 학습 완료처럼 내 정보(스트릭 등)가 바뀌는 곳에서 이 키로 새로 받게 함
export const ME_KEY = ['users', 'me'] as const

// 서버의 최신 내 정보 (연속 학습 일수처럼 자주 바뀌는 값을 보여 줄 때 씀)
// authStore의 user는 로그인·새로고침 때 한 번 채워지는 값이라, 로그인 직후에는 스트릭이 없고 학습을 마쳐도 바뀌지 않음
// - 사용자 ID를 키에 넣어, 다른 계정의 정보가 섞이지 않게 함
// - 오늘 날짜를 키에 넣어, 화면을 켜 둔 채 자정이 지나면 새로 받게 함
//   (안 그러면 어제 학습을 마쳤다는 learnedToday: true가 다음 날에도 남음. 날짜는 오늘의 질문과 같은 방식으로 사용자 타임존 기준)
export const useMe = () => {
  const userId = useAuthStore((state) => state.user?.id)
  const timezone = useAuthStore((state) => state.user?.timezone)
  const today = useToday(timezone)

  return useQuery({
    queryKey: [...ME_KEY, userId, today],
    queryFn: getMe,
    enabled: !!userId,
  })
}
