import { apiClient } from '@/api/client'
import type { ExportedNote, NoteResponse } from '@/features/note/types'

// 학습 노트 조회 (만드는 중이면 완성될 때까지 주기적으로 부름)
// 학습을 처음 완료한 순간 서버가 노트를 만들기 시작함
// 403 FORBIDDEN: 내 답변이 아니거나 없는 답변
// 404 NOTE_NOT_FOUND: 내 답변이지만 노트가 없음 (학습 완료 전이거나, 노트 기능이 생기기 전에 완료한 답변)
export const getNote = async (answerId: string, signal?: AbortSignal): Promise<NoteResponse> => {
  const res = await apiClient.get<NoteResponse>(`/notes/${encodeURIComponent(answerId)}`, { signal })
  return res.data
}

// 만들기에 실패(FAILED)한 노트를 다시 만들기 (202, 응답 시점에는 PENDING). 횟수 제한 없음
// 409 NOTE_NOT_REGENERABLE: FAILED가 아님 (만드는 중이거나 이미 완성)
export const regenerateNote = async (answerId: string): Promise<NoteResponse> => {
  const res = await apiClient.post<NoteResponse>(`/notes/${encodeURIComponent(answerId)}/regenerate`)
  return res.data
}

// 완성된 내 학습 노트 전체 (PDF로 저장하려고 한 화면에 그림). 없으면 빈 배열
export const getExportedNotes = async (signal?: AbortSignal): Promise<ExportedNote[]> => {
  const res = await apiClient.get<{ notes: ExportedNote[] }>('/notes/export', { signal })
  return res.data.notes
}
