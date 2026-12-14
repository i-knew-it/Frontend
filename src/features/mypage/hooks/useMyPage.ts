import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/authStore'
import { ME_KEY } from '@/features/auth/hooks/useMe'
import { getGrass, getUserStats, updateNickname } from '@/features/mypage/api'
import { useToday } from '@/features/question/hooks/useToday'

const STATS_KEY = ['myStats'] as const

// 사용자 ID와 오늘 날짜를 키에 넣음
// - 다른 계정의 통계가 섞이지 않게
// - 화면을 켜 둔 채 자정이 지나면 새로 받게 (잔디의 마지막 칸이 "오늘"이라서)
const useStatsKey = () => {
  const userId = useAuthStore((state) => state.user?.id)
  const timezone = useAuthStore((state) => state.user?.timezone)
  const today = useToday(timezone)
  return { userId, today }
}

export const useUserStats = () => {
  const { userId, today } = useStatsKey()
  return useQuery({
    queryKey: [...STATS_KEY, 'summary', userId, today],
    queryFn: ({ signal }) => getUserStats(signal),
    enabled: !!userId,
  })
}

export const useGrass = () => {
  const { userId, today } = useStatsKey()
  return useQuery({
    queryKey: [...STATS_KEY, 'grass', userId, today],
    queryFn: ({ signal }) => getGrass(signal),
    enabled: !!userId,
  })
}

// 닉네임 변경. 응답이 바뀐 뒤의 내 정보라서 로그인 상태(authStore)와 내 정보 캐시를 함께 바꿈
export const useUpdateNickname = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (nickname: string) => updateNickname(nickname),
    onSuccess: (updated) => {
      // 응답을 기다리는 사이 다른 계정으로 바뀌었으면 지금 계정을 덮어쓰지 않음
      const { user, setUser } = useAuthStore.getState()
      if (user?.id === updated.id) setUser({ ...user, ...updated })
      void queryClient.invalidateQueries({ queryKey: ME_KEY })
    },
  })
}
