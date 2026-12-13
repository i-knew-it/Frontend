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
    onSuccess: (data, { userId }) => queryClient.setQueryData([...USER_SETTINGS_KEY, userId], data),
    // 실패했을 때도 서버의 실제 값으로 화면을 맞춤
    onError: () => void queryClient.invalidateQueries({ queryKey: USER_SETTINGS_KEY }),
  })
}
