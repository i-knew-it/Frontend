import { apiClient } from '@/api/client'
import type { DeleteAccountRequest, UserSettings, UserSettingsUpdate } from '@/features/settings/types'

// 내 학습 설정 조회. 403 ONBOARDING_REQUIRED: 온보딩 미완료
export const getUserSettings = async (signal?: AbortSignal): Promise<UserSettings> => {
  const res = await apiClient.get<UserSettings>('/users/me/settings', { signal })
  return res.data
}

// 내 학습 설정 변경 (바뀐 뒤의 설정을 돌려줌)
// 오늘의 질문이 이미 정해졌으면 그 질문은 그대로이고, 다음 질문부터 적용됨
// 400 VALIDATION_ERROR: 빈 목록, 지원하지 않는 분야, 중복, 수준 누락
export const updateUserSettings = async (body: UserSettingsUpdate): Promise<UserSettings> => {
  const res = await apiClient.patch<UserSettings>('/users/me/settings', body)
  return res.data
}

// 탈퇴 확인 인증번호 받기 (비밀번호가 없는 계정용, 204, 10분 유효)
// 400 VALIDATION_ERROR: 비밀번호로 확인하는 계정
// 429 TOO_MANY_REQUESTS: 60초 안에 다시 요청했거나 1시간에 5회 초과 (Retry-After 헤더에 남은 초)
export const sendDeletionCode = async (): Promise<void> => {
  await apiClient.post('/users/me/deletion-code')
}

// 회원 탈퇴 (204). 바로 모든 기기에서 로그아웃되고, 30일 동안은 로그인 화면에서 복구할 수 있음
// 400 INVALID_PASSWORD: 비밀번호 오답 (401이 아님: 401이면 토큰 만료로 보고 로그아웃시키게 되므로 서버가 400으로 줌)
// 400 EMAIL_CODE_INVALID: 인증번호 오답·만료, 400 VALIDATION_ERROR: 계정에 맞는 확인 값이 없음
// 429 TOO_MANY_REQUESTS: 비밀번호 5회 오답 (15분 차단)
export const deleteAccount = async (body: DeleteAccountRequest): Promise<void> => {
  await apiClient.delete('/users/me', { data: body })
}
