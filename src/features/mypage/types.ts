import type { Streak } from '@/features/auth/types'
import type { CalendarDay } from '@/features/history/types'
import type { ConceptTag } from '@/features/study/types'

// 분야별 성취도 (백엔드 FieldStat)
export interface FieldStat {
  conceptTag: ConceptTag
  // 이 분야에서 학습을 완료한 답변 수
  learnedCount: number
  // 그 답변들의 피드백 판정 수 (판단 보류는 빠짐)
  correct: number
  missing: number
  wrong: number
  // 맞음 / (맞음 + 빠뜨림 + 오류), 소수 둘째 자리까지. 판정이 없으면 null
  accuracy: number | null
}

// GET /users/me/stats 응답 (백엔드 UserStatsResponse)
export interface UserStats {
  // 학습을 완료한 날 수
  totalLearnedDays: number
  // 제출한 답변 수 (삭제한 답변 제외)
  totalAnswers: number
  streak: Streak
  // 지금 학습 설정의 분야가 먼저(설정 순서), 설정에서 뺐지만 학습한 적 있는 분야가 뒤
  fields: FieldStat[]
  // 학습을 3번 이상 완료한 분야 중 정답률이 낮은 순 최대 3개
  weakFields: ConceptTag[]
}

// GET /users/me/stats/grass 응답 (백엔드 GrassResponse): 최근 1년 중 학습을 완료한 날
export interface GrassResponse {
  // "2025-12-15" ~ "2026-12-14" (양끝 포함, 계정 시간대 기준)
  from: string
  to: string
  // 날짜 오름차순
  days: CalendarDay[]
}
