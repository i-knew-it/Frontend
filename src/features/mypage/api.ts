import { apiClient } from '@/api/client'
import type { User } from '@/features/auth/types'
import type { GrassResponse, UserStats } from '@/features/mypage/types'

export const getUserStats = async (signal?: AbortSignal): Promise<UserStats> => {
  const res = await apiClient.get<UserStats>('/users/me/stats', { signal })
  return res.data
}

// 오늘(계정 시간대)을 포함한 최근 365일
export const getGrass = async (signal?: AbortSignal): Promise<GrassResponse> => {
  const res = await apiClient.get<GrassResponse>('/users/me/stats/grass', { signal })
  return res.data
}

// 닉네임 변경 → 바뀐 뒤의 내 정보 (GET /users/me와 같은 모양)
// 409 NICKNAME_ALREADY_EXISTS: 이미 쓰는 닉네임 / 400 VALIDATION_ERROR: 형식 오류
export const updateNickname = async (nickname: string): Promise<User> => {
  const res = await apiClient.patch<User>('/users/me/profile', { nickname })
  return res.data
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
  newPasswordConfirm: string
}

// 비밀번호 변경 → 새 Access Token (Refresh 쿠키도 서버가 새로 심음)
// 다른 기기는 모두 로그아웃되고, 이 기기는 새 토큰으로 로그인 상태가 이어짐
// 400 INVALID_PASSWORD: 지금 비밀번호가 틀림 (401이 아니라서 로그아웃되지 않음)
// 429 TOO_MANY_REQUESTS: 5번 틀려서 15분 차단 (Retry-After)
export const changePassword = async (body: ChangePasswordRequest): Promise<string> => {
  const res = await apiClient.patch<{ accessToken: string }>('/users/me/password', body)
  return res.data.accessToken
}
