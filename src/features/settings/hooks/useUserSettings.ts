import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getUserSettings, updateUserSettings } from '@/features/settings/api'
import { useAuthStore } from '@/features/auth/authStore'
import type { UserSettingsUpdate } from '@/features/settings/types'

// ['users', 'me']로 시작하면 내 정보(ME_KEY)를 새로 받을 때 함께 다시 받게 되므로 따로 둠
export const USER_SETTINGS_KEY = ['userSettings'] as const

// 사용자 ID를 키에 넣어, 다른 계정의 설정이 섞이지 않게 함
export const useUserSettings = () => {
  const userId = useAuthStore((state) => state.user?.id)

  return useQuery({
    queryKey: [...USER_SETTINGS_KEY, userId],
    queryFn: ({ signal }) => getUserSettings(signal),
    enabled: !!userId,
  })
}

// 학습 설정 변경. 요청한 사용자의 캐시에만 결과를 넣음
// (응답을 기다리는 사이 계정이 바뀌어도, 지금 계정의 캐시를 덮어쓰지 않게 요청 때의 ID를 함께 넘김)
export const useUpdateUserSettings = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ body }: { body: UserSettingsUpdate; userId: string | undefined }) => updateUserSettings(body),
    // 진행 중인 조회를 먼저 취소한 뒤 저장 결과를 넣음
    // (화면에 다시 들어와 뒤에서 돌던 조회가 저장보다 늦게 끝나면, 저장한 값을 옛날 값으로 덮어쓰므로)
    onSuccess: async (data, { userId }) => {
      const key = [...USER_SETTINGS_KEY, userId]
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData(key, data)
    },
    // 실패했을 때도 서버의 실제 값으로 화면을 맞춤
    onError: () => void queryClient.invalidateQueries({ queryKey: USER_SETTINGS_KEY }),
  })
}
