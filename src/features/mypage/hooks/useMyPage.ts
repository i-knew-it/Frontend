import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/authStore'
import { ME_KEY } from '@/features/auth/hooks/useMe'
import type { User } from '@/features/auth/types'
import { getGrass, getUserStats, removeProfileImage, updateNickname, uploadProfileImage } from '@/features/mypage/api'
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

// 바뀐 내 정보(응답)를 로그인 상태(authStore)와 내 정보 캐시에 함께 넣음
// changes: 바꿀 값 (응답 전체, 또는 사진 삭제처럼 응답이 없을 때는 바뀐 값만)
const applyMyChanges = async (queryClient: QueryClient, userId: string, changes: Partial<User>) => {
  // 이 계정의 내 정보 조회가 진행 중이면 먼저 취소 (늦게 끝나면 바꾸기 전 값으로 덮어씀)
  const myKey = [...ME_KEY, userId]
  await queryClient.cancelQueries({ queryKey: myKey })

  // 응답을 기다리는 사이 다른 계정으로 바뀌었으면 지금 계정을 덮어쓰지 않음
  const { user, setUser } = useAuthStore.getState()
  if (user?.id !== userId) return
  setUser({ ...user, ...changes })
  // 프로필은 내 정보 캐시(useMe)를 보므로 여기에도 바로 넣음
  // (다시 받기만 시키면, 그 조회가 실패했을 때 바꾸기 전 값이 계속 보임)
  queryClient.setQueriesData<User>({ queryKey: myKey }, (old) => old && { ...old, ...changes })
  // 다른 값도 최신으로 맞추도록 다시 받기는 그대로 둠
  void queryClient.invalidateQueries({ queryKey: myKey })
}

// 닉네임 변경. 응답이 바뀐 뒤의 내 정보
export const useUpdateNickname = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (nickname: string) => updateNickname(nickname),
    onSuccess: (updated) => applyMyChanges(queryClient, updated.id, updated),
  })
}

// 프로필 사진 바꾸기 (업로드 주소 받기 → 저장소에 올리기 → 저장). 응답이 바뀐 뒤의 내 정보
export const useUploadProfileImage = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => uploadProfileImage(file),
    onSuccess: (updated) => applyMyChanges(queryClient, updated.id, updated),
  })
}

// 프로필 사진 지우기. 응답이 없어서(204) 요청한 계정의 사진만 비움
export const useRemoveProfileImage = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      // 응답을 기다리는 사이 계정이 바뀌어도 원래 계정에만 반영하도록, 요청할 때의 계정을 기억해 둠
      const userId = useAuthStore.getState().user?.id
      await removeProfileImage()
      return userId
    },
    onSuccess: (userId) => {
      if (userId) return applyMyChanges(queryClient, userId, { profileImageUrl: null })
    },
  })
}
