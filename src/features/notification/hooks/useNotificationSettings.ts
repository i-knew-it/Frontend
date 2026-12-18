import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getNotificationSettings, updateNotificationSettings } from '@/features/notification/api'
import { useAuthStore } from '@/features/auth/authStore'

export const NOTIFICATION_SETTINGS_KEY = ['notifications', 'settings'] as const

// 사용자 ID를 키에 넣어, 다른 계정의 설정이 섞이지 않게 함
export const useNotificationSettings = () => {
  const userId = useAuthStore((state) => state.user?.id)

  return useQuery({
    queryKey: [...NOTIFICATION_SETTINGS_KEY, userId],
    queryFn: getNotificationSettings,
    enabled: !!userId,
  })
}

// 알림 설정 변경 (보낸 항목만 바뀌고, 서버가 변경 후 설정을 돌려줌)
export const useUpdateNotificationSettings = () => {
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.id)

  return useMutation({
    mutationFn: updateNotificationSettings,
    onSuccess: (data) => queryClient.setQueryData([...NOTIFICATION_SETTINGS_KEY, userId], data),
    // 실패했을 때도 서버의 실제 값으로 화면을 맞춤
    onError: () => void queryClient.invalidateQueries({ queryKey: NOTIFICATION_SETTINGS_KEY }),
  })
}
