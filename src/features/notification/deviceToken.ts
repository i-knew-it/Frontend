import { deleteFcmToken } from '@/features/notification/api'

// 이 기기(브라우저)에 등록한 FCM 토큰. 로그아웃할 때 서버에서 지우려고 기억해 둠
const TOKEN_STORAGE_KEY = 'fcmToken'

export const getStoredDeviceToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export const storeDeviceToken = (token: string): void => {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // 저장 공간을 못 쓰면 로그아웃 때 서버에서 못 지울 뿐, 알림 자체에는 영향 없음
  }
}

// 이 기기의 토큰을 서버에서 지워, 이전 계정의 알림이 이 기기로 오지 않게 함
// 로그아웃 요청보다 먼저(Access Token이 유효할 때) 불러야 하고, 실패해도 로그아웃을 막지 않으므로 에러를 던지지 않음
export const unregisterDeviceToken = async (): Promise<void> => {
  const token = getStoredDeviceToken()
  if (!token) return
  try {
    await deleteFcmToken({ token })
  } catch {
    // 로그아웃 뒤에는 다시 지울 수 없으니 여기서 멈춤 (서버는 보낼 때 만료된 토큰을 알아서 정리함)
  }
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // 위와 같음
  }
}
