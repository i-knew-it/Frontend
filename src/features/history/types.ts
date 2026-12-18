import type { FeedbackStatus } from '@/features/answer/types'
import type { NoteStatus } from '@/features/note/types'
import type { ConceptTag, LevelType } from '@/features/study/types'

// 학습을 완료한 하루 (백엔드 CalendarDay). 하루에 답변은 하나라 날짜마다 answerId가 하나
export interface CalendarDay {
  // "2026-12-01" (사용자 시간대 기준 답변한 날)
  date: string
  answerId: string
}

// GET /history/calendar?month=YYYY-MM 응답 (백엔드 CalendarResponse)
export interface CalendarResponse {
  // "2026-12"
  month: string
  // 학습을 완료한 날만, 날짜 오름차순 (완료한 날이 없으면 빈 배열)
  days: CalendarDay[]
}

// 학습 기록 목록의 한 항목 = 제출한 답변 1건 (백엔드 HistoryItem). 답변 원문은 담기지 않음
export interface HistoryItem {
  answerId: string
  // "2026-12-10"
  answeredDate: string
  questionContent: string
  conceptTag: ConceptTag
  difficulty: LevelType
  feedbackStatus: FeedbackStatus
  learningCompleted: boolean
  // 노트가 없으면 null (학습 완료 전이거나, 노트 기능이 생기기 전에 완료한 답변)
  noteStatus: NoteStatus | null
}

// GET /history 응답 한 페이지 (백엔드 HistoryListResponse)
export interface HistoryListResponse {
  // 최신순 (답변한 날 내림차순)
  items: HistoryItem[]
  // 다음 페이지를 받을 때 cursor로 그대로 보냄. 마지막 페이지면 null
  nextCursor: string | null
}
