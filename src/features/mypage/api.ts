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

// 프로필 사진으로 받는 형식과 크기 (서버와 같은 규칙. 미리 검사해서 쓸데없는 요청을 줄임)
export const PROFILE_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
export const PROFILE_IMAGE_MAX_BYTES = 2 * 1024 * 1024

// 저장소(S3)에 직접 올리다 실패함 (우리 서버의 오류 응답이 아니라서 따로 구분)
export class StorageUploadError extends Error {
  constructor() {
    super('사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.')
    this.name = 'StorageUploadError'
  }
}

interface ProfileImageUploadResponse {
  uploadUrl: string
  key: string
  contentType: string
  expiresInSeconds: number
}

// ① 업로드 주소 받기 (5분 유효). 형식과 크기가 서명에 들어가서, 실제 파일이 다르면 저장소가 거절함
// 400 VALIDATION_ERROR: 지원하지 않는 형식·크기 / 503 STORAGE_UNAVAILABLE: 저장소가 꺼져 있음
const requestProfileImageUpload = async (file: File): Promise<ProfileImageUploadResponse> => {
  const res = await apiClient.post<ProfileImageUploadResponse>('/users/me/profile-image/upload-url', {
    contentType: file.type,
    size: file.size,
  })
  return res.data
}

// ② 저장소(S3)에 파일을 직접 올림
// apiClient를 쓰지 않음: 우리 서버 주소·로그인 토큰 헤더·쿠키가 붙으면 S3 서명이 맞지 않아 거절됨
// Content-Type은 ①에서 말한 형식과 똑같아야 함
const uploadToStorage = async ({ uploadUrl, contentType }: ProfileImageUploadResponse, file: File) => {
  let res: Response
  try {
    res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: file,
      // 저장소가 응답하지 않을 때 끝없이 기다리지 않게
      signal: AbortSignal.timeout(30_000),
    })
  } catch {
    // 연결 실패·시간 초과 (브라우저 오류 문구는 영어라 바꿔서 보여 줌)
    throw new StorageUploadError()
  }
  if (!res.ok) throw new StorageUploadError()
}

// ③ 올린 파일의 key로 프로필 사진을 바꿈 → 바뀐 내 정보(profileImageUrl 포함)
// 서버가 실제 파일의 형식·크기를 다시 확인하고, 이전 사진은 지움
const confirmProfileImage = async (key: string): Promise<User> => {
  const res = await apiClient.put<User>('/users/me/profile-image', { key })
  return res.data
}

// 프로필 사진 바꾸기: ①~③을 차례로
export const uploadProfileImage = async (file: File): Promise<User> => {
  const upload = await requestProfileImageUpload(file)
  await uploadToStorage(upload, file)
  return confirmProfileImage(upload.key)
}

// 프로필 사진 지우기 (기본 모습으로). 사진이 없어도 204
export const removeProfileImage = async (): Promise<void> => {
  await apiClient.delete('/users/me/profile-image')
}
