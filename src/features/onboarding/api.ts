import { apiClient } from '@/api/client'
import type { ConceptTag, LevelType } from '@/features/study/types'

export interface OnboardingRequest {
  fields: { conceptTag: ConceptTag; level: LevelType }[]
  // "09:00" 형식. 보내지 않으면 백엔드가 알림 꺼짐으로 저장
  notifyAt?: string
  // IANA 타임존 (예: Asia/Seoul)
  timezone: string
}

// 성공하면 본문 없이 200. 이미 완료했으면 409 ONBOARDING_ALREADY_DONE
export const completeOnboarding = async (body: OnboardingRequest): Promise<void> => {
  await apiClient.post('/onboarding/complete', body)
}
