// POST·DELETE /notifications/fcm-token 요청 (백엔드 FcmTokenRequest)
export interface FcmTokenRequest {
  // 브라우저가 FCM에서 받은 등록 토큰 (512자 이하)
  token: string
  // 기기 구분용 표시(선택, 255자 이하). 삭제할 때는 무시됨
  deviceInfo?: string
}

// GET /notifications/settings 응답, PATCH 응답 (백엔드 NotificationSettingsResponse)
export interface NotificationSettings {
  enabled: boolean
  // 사용자 타임존 기준 알림 시각 "HH:mm"
  notifyAt: string
}

// PATCH /notifications/settings 요청. 보낸 항목만 바뀜
export interface NotificationSettingsUpdate {
  enabled?: boolean
  notifyAt?: string
}
