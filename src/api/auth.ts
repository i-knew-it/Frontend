import { apiClient, refreshAccessToken } from '@/api/client'
import { useAuthStore } from '@/stores/authStore'
import type { User } from '@/types/auth'

// 내 정보 조회
export const getMe = async (): Promise<User> => {
  const res = await apiClient.get<User>('/users/me')
  return res.data
}

// 앱 시작·새로고침 시 로그인 상태 복구
// 메모리의 Access Token은 새로고침하면 사라지므로
// 쿠키의 Refresh Token으로 다시 받고 → 내 정보까지 불러옴
export const restoreSession = async (): Promise<void> => {
  try {
    const accessToken = await refreshAccessToken()
    const user = await getMe()
    useAuthStore.getState().setAuth(accessToken, user)
  } catch {
    // 쿠키가 없거나 만료됨 → 로그인 안 된 상태로 시작
    useAuthStore.getState().clearAuth()
  }
}
