export type ChatRole = 'user' | 'assistant'

// 서버가 저장한 대화 메시지 (백엔드 ChatMessageResponse. role은 대문자로 내려와서 features/chat/api.ts에서 소문자로 바꿈)
export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  createdAt: string
}

// GET /answers/:answerId/chat, GET /chat (오래된 것부터)
export interface ChatHistoryResponse {
  messages: ChatMessage[]
}

// POST /answers/:answerId/chat, POST /chat 의 스트리밍 응답(text/event-stream)에 오는 이벤트들
// 이벤트 종류는 두 가지 방식 모두 읽음: "event: token" 같은 이벤트 이름, 또는 data 안의 "type": "delta"
// token(delta): AI 응답 조각, done: 끝 (저장된 AI 메시지가 함께 올 수도 있음), error: 스트림이 시작된 뒤의 실패
export interface ChatTokenEvent {
  // 조각 글자. 서버 형식에 따라 text 또는 content
  text?: string
  content?: string
}

export interface ChatErrorEvent {
  code?: string
  message?: string
}
