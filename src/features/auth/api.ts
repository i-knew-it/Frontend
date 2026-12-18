import axios from 'axios'
import { apiClient, refreshAccessToken } from '@/api/client'
import { useAuthStore } from '@/features/auth/authStore'
import type { AuthResponse, User } from '@/features/auth/types'
import { unregisterDeviceToken } from '@/features/notification/deviceToken'
import { refreshPushTokenIfAllowed } from '@/features/notification/pushToken'

export interface LoginRequest {
  email: string
  password: string
}

export interface SignupRequest {
  email: string
  password: string
  passwordConfirm: string
  nickname: string
  // 이메일 인증(verifyEmail)에서 받은 토큰. 없거나 만료·다른 이메일이면 400 EMAIL_VERIFICATION_REQUIRED
  verificationToken: string
}

// 가입 전 이메일 인증번호 발송 (6자리, 10분 유효)
// 409 EMAIL_ALREADY_EXISTS: 이미 가입된 이메일 / 409 ACCOUNT_PENDING_DELETION: 탈퇴 유예 중인 이메일 (메일을 보내지 않음)
// 429 TOO_MANY_REQUESTS: 60초 안에 다시 요청했거나 1시간에 5회 초과 (Retry-After 헤더에 남은 초)
export const requestEmailVerificationCode = async (email: string): Promise<void> => {
  await apiClient.post('/auth/verify-email/code', { email })
}

export interface VerifyEmailResponse {
  // 가입 요청에 그대로 실어 보냄
  verificationToken: string
  // 토큰 유효 시간(초, 기본 30분). 지나면 다시 인증해야 함
  expiresInSeconds: number
}

// 인증번호 확인 → 가입용 인증 토큰 (번호는 확인과 함께 소모됨)
// 400 EMAIL_CODE_INVALID: 틀림·만료·5번 틀려서 무효 (서버가 구분해 주지 않음 → 새로 받으라고 안내)
export const verifyEmail = async (email: string, code: string): Promise<VerifyEmailResponse> => {
  const res = await apiClient.post<VerifyEmailResponse>('/auth/verify-email', { email, code })
  return res.data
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

// 탈퇴 유예(30일) 중인 계정 복구용 인증번호 받기 (비밀번호가 없는 구글 계정용, 10분 유효)
// 가입·탈퇴 여부를 알려 주지 않으려고 결과와 상관없이 항상 204 (유예 중인 비밀번호 없는 계정일 때만 실제로 보냄)
// 429 TOO_MANY_REQUESTS: 같은 IP에서 분당 20회 초과
export const sendRestoreCode = async (email: string): Promise<void> => {
  await apiClient.post('/auth/account/restore/code', { email })
}

// 비밀번호로 가입한 계정은 password, 구글 계정은 메일로 받은 code
export type RestoreAccountRequest = { email: string } & ({ password: string } | { code: string })

// 탈퇴 유예 중인 계정을 되살리고 바로 로그인 (응답은 로그인과 같음)
// 400 EMAIL_CODE_INVALID: 인증번호 오답·만료, 401 INVALID_CREDENTIALS: 유예 중인 계정이 없거나 비밀번호 불일치
// 429 TOO_MANY_REQUESTS: 로그인과 같은 시도 제한
export const restoreAccount = async (body: RestoreAccountRequest): Promise<AuthResponse> => {
  const res = await apiClient.post<AuthResponse>('/auth/account/restore', body)
  return res.data
}

export const signup = async (body: SignupRequest): Promise<AuthResponse> => {
  const res = await apiClient.post<AuthResponse>('/auth/signup', body)
  return res.data
}

// 비밀번호 재설정 메일 요청. 가입된 이메일이든 아니든 항상 200(본문 없음)이라 가입 여부는 알 수 없음
// 400 VALIDATION_ERROR: 이메일 형식, 429 TOO_MANY_REQUESTS: 같은 이메일로 1시간에 3회 초과 (Retry-After 헤더에 남은 초)
export const requestPasswordReset = async (email: string): Promise<void> => {
  await apiClient.post('/auth/password/forgot', { email })
}

export interface ResetPasswordRequest {
  // 메일 링크(/reset-password?token=...)의 token
  token: string
  newPassword: string
  newPasswordConfirm: string
}

// 새 비밀번호 설정 (링크는 30분 유효, 1회용)
// 400 INVALID_RESET_TOKEN: 링크가 만료됐거나 이미 사용됨(링크가 새로 필요함)
// 400 VALIDATION_ERROR: 비밀번호 규칙 위반·확인 불일치(링크는 그대로 유효해서 다시 입력하면 됨)
// 성공하면 서버가 모든 기기의 Refresh Token을 지우므로, 이 기기의 로그인 상태도 같이 비움 (자동 로그인은 안 됨)
// 단, 요청하는 사이 로그아웃·다른 계정 로그인이 있었다면 지금 세션은 건드리지 않음 (요청 때와 같은 사용자일 때만 비움)
export const resetPassword = async (body: ResetPasswordRequest): Promise<void> => {
  const startUserId = useAuthStore.getState().user?.id
  await apiClient.post('/auth/password/reset', body)
  const { user, clearAuth } = useAuthStore.getState()
  if (user?.id === startUserId) clearAuth()
}

// 서버에서 Refresh Token을 지운 뒤에만 이 기기에서도 로그아웃 처리
// (요청이 실패했는데 화면만 로그아웃하면, 쿠키가 살아 있어 새로고침 시 다시 로그인됨)
// 실패하면 에러를 던지므로 호출하는 쪽에서 안내·재시도를 처리
export const logout = async (): Promise<void> => {
  // 이 기기의 푸시 토큰을 먼저 지움 (로그아웃하면 Access Token을 잃어 지울 수 없고, 이전 계정 알림이 이 기기로 옴)
  // 실패해도 로그아웃은 그대로 진행
  const startUserId = useAuthStore.getState().user?.id
  await unregisterDeviceToken()
  // 토큰 정리를 기다리는(최대 5초) 사이 다른 로그아웃이 끝나고 다른 계정으로 로그인했다면,
  // 이 로그아웃 요청은 보내지 않음 (보내면 새로 로그인한 계정이 로그아웃됨)
  // 사용자가 비어 있기만 한 경우(토큰 재발급 실패로 상태만 비워짐)는 계정이 바뀐 게 아니므로 그대로 보냄
  // (안 보내면 서버의 Refresh Token 쿠키가 살아 있어 새로고침 시 다시 로그인됨. 쿠키로 처리되어 Access Token 없이도 보낼 수 있음)
  const currentUserId = useAuthStore.getState().user?.id
  if (currentUserId !== undefined && currentUserId !== startUserId) return
  try {
    // 제한 시간을 둠 (axios 기본값은 무한 대기라, 서버가 멈추면 로그아웃 버튼 잠금이 영원히 풀리지 않음)
    await apiClient.post('/auth/logout', null, { timeout: 10_000 })
  } catch (e) {
    // 로그아웃이 실패하면 로그인은 유지되는데 토큰만 지워진 상태라, 이 기기로 알림이 오지 않음
    // 같은 사용자가 아직 로그인돼 있을 때만 토큰을 다시 등록해 둠 (비워진 상태에서는 인증 없이 요청이 나감)
    // 결과를 기다리지 않아서, 재등록이 실패해도 원래 로그아웃 오류가 그대로 전달됨
    if (startUserId !== undefined && useAuthStore.getState().user?.id === startUserId) void refreshPushTokenIfAllowed()
    throw e
  }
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
