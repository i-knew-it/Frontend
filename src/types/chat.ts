export type ChatRole = 'user' | 'assistant'

// 서버가 저장한 대화 메시지 (백엔드 ChatMessageResponse. role은 소문자로 내려옴)
export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  createdAt: string
}

// GET /answers/:answerId/chat (오래된 것부터)
export interface ChatHistoryResponse {
  messages: ChatMessage[]
}

// POST /answers/:answerId/chat 의 스트리밍 응답(text/event-stream)에 오는 이벤트들
// token: AI 응답 조각, done: 저장된 AI 메시지 전체, error: 스트림이 시작된 뒤의 실패
export interface ChatTokenEvent {
  text: string
}

export interface ChatErrorEvent {
  code?: string
  message?: string
}
