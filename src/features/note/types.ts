import type { ConceptTag, LevelType } from '@/features/study/types'

// 백엔드 NoteStatus: 학습 노트 생성 상태
// PENDING: AI가 만드는 중 / COMPLETED: 완성 / FAILED: 실패 (다시 만들기 가능)
export type NoteStatus = 'PENDING' | 'COMPLETED' | 'FAILED'

// GET /notes/:answerId, POST /notes/:answerId/regenerate 응답 (백엔드 NoteResponse)
export interface NoteResponse {
  answerId: string
  status: NoteStatus
  // 마크다운 본문. COMPLETED일 때만 있고 PENDING·FAILED는 null
  content: string | null
}

// GET /notes/export 응답의 노트 한 개 (완성된 노트만, 답변일 오름차순)
export interface ExportedNote {
  answerId: string
  // 답변한 날 (YYYY-MM-DD)
  answeredDate: string
  conceptTag: ConceptTag
  difficulty: LevelType
  // 질문 원문
  question: string
  // 노트 마크다운
  content: string
}
