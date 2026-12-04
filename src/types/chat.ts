export type ChatRole = 'user' | 'assistant'

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  createdAt: string
}

// GET /answers/:answerId/chat
export interface ChatHistoryResponse {
  messages: ChatMessage[]
}

// POST /answers/:answerId/chat 의 스트리밍 응답(text/event-stream)에서 한 줄(data:)이 담고 있는 내용
export type ChatStreamEvent =
  | { type: 'delta'; content: string } // AI가 쓰고 있는 글자 조각
  | { type: 'done' } // 답변 끝
  | { type: 'error' } // AI 호출 실패
