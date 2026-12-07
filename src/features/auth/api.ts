import axios from 'axios'
import { apiClient, refreshAccessToken } from '@/api/client'
import { useAuthStore } from '@/features/auth/authStore'
import type { AuthResponse, User } from '@/features/auth/types'

export interface LoginRequest {
  email: string
  password: string
}

export interface SignupRequest {
  email: string
  password: string
  passwordConfirm: string
  nickname: string
}

// 닉네임 중복 확인 (참고용: 확인한 뒤 가입 전에 다른 사람이 먼저 쓰면 가입이 409 NICKNAME_ALREADY_EXISTS로 실패함)
// 400 VALIDATION_ERROR: 형식 오류, 429 TOO_MANY_REQUESTS: 같은 IP에서 분당 20회 초과(로그인·가입과 합산)
export const checkNickname = async (nickname: string): Promise<boolean> => {
  const res = await apiClient.get<{ available: boolean }>('/auth/nickname/check', { params: { nickname } })
  return res.data.available
}

// 내 정보 조회
export const getMe = async (): Promise<User> => {
  const res = await apiClient.get<User>('/users/me')
  return res.data
}

export const login = async (body: LoginRequest): Promise<AuthResponse> => {
  const res = await apiClient.post<AuthResponse>('/auth/login', body)
  return res.data
}

export const signup = async (body: SignupRequest): Promise<AuthResponse> => {
  const res = await apiClient.post<AuthResponse>('/auth/signup', body)
  return res.data
}

// 서버에서 Refresh Token을 지운 뒤에만 이 기기에서도 로그아웃 처리
// (요청이 실패했는데 화면만 로그아웃하면, 쿠키가 살아 있어 새로고침 시 다시 로그인됨)
// 실패하면 에러를 던지므로 호출하는 쪽에서 안내·재시도를 처리
export const logout = async (): Promise<void> => {
  await apiClient.post('/auth/logout')
  useAuthStore.getState().clearAuth()
}

// 로그인·가입 성공 후 토큰과 사용자 정보를 한 번에 저장
// (따로 저장하면 토큰만 들어간 순간 라우트 가드가 사용자 정보 없이 이동해버림)
export const saveAuth = ({ accessToken, user }: AuthResponse): void => {
  useAuthStore.getState().setAuth(accessToken, user)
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
