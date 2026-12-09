import { useEffect } from 'react'
import { useAuthStore } from '@/features/auth/authStore'
import { isPushAvailable, registerPushToken } from '@/features/notification/pushToken'

// 로그인한 상태에서 알림 권한이 이미 허용돼 있으면, 토큰을 서버에 다시 등록해 둠
// (FCM 토큰은 바뀔 수 있고 서버는 만료된 토큰을 지우므로, 접속할 때마다 갱신해야 알림이 끊기지 않음)
// 권한을 묻는 것은 여기서 하지 않음. 설정 화면에서 사용자가 알림을 켤 때만 물어봄
const PushTokenRegistrar = () => {
  const userId = useAuthStore((state) => state.user?.id)

  useEffect(() => {
    if (!userId) return
    void (async () => {
      try {
        if (!(await isPushAvailable()) || Notification.permission !== 'granted') return
        await registerPushToken()
      } catch {
        // 화면에 알릴 일은 아니고, 다음에 접속할 때 다시 시도함
      }
    })()
  }, [userId])

  return null
}

export default PushTokenRegistrar
