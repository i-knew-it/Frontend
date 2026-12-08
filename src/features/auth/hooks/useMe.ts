import { useQuery } from '@tanstack/react-query'
import { getMe } from '@/features/auth/api'
import { useAuthStore } from '@/features/auth/authStore'

// 내 정보 캐시 키. 학습 완료처럼 내 정보(스트릭 등)가 바뀌는 곳에서 이 키로 새로 받게 함
export const ME_KEY = ['users', 'me'] as const

// 서버의 최신 내 정보 (연속 학습 일수처럼 자주 바뀌는 값을 보여 줄 때 씀)
// authStore의 user는 로그인·새로고침 때 한 번 채워지는 값이라, 로그인 직후에는 스트릭이 없고 학습을 마쳐도 바뀌지 않음
// 사용자 ID를 키에 넣어, 다른 계정의 정보가 섞이지 않게 함
export const useMe = () => {
  const userId = useAuthStore((state) => state.user?.id)

  return useQuery({
    queryKey: [...ME_KEY, userId],
    queryFn: getMe,
    enabled: !!userId,
  })
}
