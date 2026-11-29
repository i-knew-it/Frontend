import axios from 'axios'
import { apiClient, refreshAccessToken } from '@/api/client'
import { useAuthStore } from '@/stores/authStore'
import type { User } from '@/types/auth'

// 내 정보 조회
export const getMe = async (): Promise<User> => {
  const res = await apiClient.get<User>('/users/me')
  return res.data
}

// 로그인 상태 복구 결과
// - authenticated: 로그인 상태 복구 성공
// - unauthenticated: 로그인 안 된 상태로 확정 (쿠키 없음·만료·무효)
// - error: 네트워크·서버 오류로 아직 알 수 없음 → 다시 시도 필요
export type RestoreResult = 'authenticated' | 'unauthenticated' | 'error'

// 앱 시작·새로고침 시 로그인 상태 복구
// 메모리의 Access Token은 새로고침하면 사라지므로
// 쿠키의 Refresh Token으로 다시 받고 → 내 정보까지 불러옴
export const restoreSession = async (): Promise<RestoreResult> => {
  try {
    // 토큰 저장은 refreshAccessToken()이 함
    // (getMe 도중 401로 재발급되면 인터셉터가 최신 토큰으로 바꿔두므로
    //  여기서 토큰을 다시 저장하면 오래된 토큰으로 덮어쓰게 됨)
    await refreshAccessToken()
    const user = await getMe()
    useAuthStore.getState().setUser(user)
    return 'authenticated'
  } catch (error) {
    // 401만 "로그인 안 됨"으로 확정
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      useAuthStore.getState().clearAuth()
      return 'unauthenticated'
    }
    // 네트워크 오류·5xx 등은 로그인 여부를 판단할 수 없으므로 로그아웃시키지 않음
    return 'error'
  }
}
