import { apiClient } from '@/api/client'
import type {
  FcmTokenRequest,
  NotificationSettings,
  NotificationSettingsUpdate,
} from '@/features/notification/types'

// FCM 토큰 등록. 같은 토큰을 다시 보내도 갱신만 하므로 로그인할 때마다 불러도 됨 (200, 본문 없음)
// 사용자당 최대 5개(넘으면 가장 오래된 것부터 지워짐), 다른 계정이 쓰던 토큰이면 지금 계정으로 옮겨짐
// 400 VALIDATION_ERROR: 토큰 없음·512자 초과·사용할 수 없는 문자
export const registerFcmToken = async (body: FcmTokenRequest): Promise<void> => {
  await apiClient.post('/notifications/fcm-token', body)
}

// FCM 토큰 삭제 (204). 없는 토큰이나 남의 토큰이어도 같은 응답
// 로그아웃하면 Access Token을 잃어 호출할 수 없으므로, 로그아웃 요청보다 먼저 불러야 함
// signal로 요청을 취소할 수 있음 (로그아웃이 응답 없는 요청에 묶이지 않게)
export const deleteFcmToken = async (body: FcmTokenRequest, signal?: AbortSignal): Promise<void> => {
  await apiClient.delete('/notifications/fcm-token', { data: body, signal })
}

// 알림 설정 조회. 403 ONBOARDING_REQUIRED: 온보딩 미완료
export const getNotificationSettings = async (): Promise<NotificationSettings> => {
  const res = await apiClient.get<NotificationSettings>('/notifications/settings')
  return res.data
}

// 알림 설정 변경 (보낸 항목만 바뀌고, 변경 후 설정을 돌려줌)
// 400 VALIDATION_ERROR: 시각 형식 오류, 403 ONBOARDING_REQUIRED: 온보딩 미완료
export const updateNotificationSettings = async (body: NotificationSettingsUpdate): Promise<NotificationSettings> => {
  const res = await apiClient.patch<NotificationSettings>('/notifications/settings', body)
  return res.data
}
