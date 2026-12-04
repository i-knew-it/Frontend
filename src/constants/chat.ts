// 답변 하나당 사용자가 보낼 수 있는 메시지 수 (백엔드가 정한 값. 넘기면 409 CHAT_LIMIT_EXCEEDED)
// AI가 먼저 던지는 첫 질문은 세지 않음. 화면에서는 남은 횟수 안내와 입력창 비활성화에만 쓰고, 최종 판단은 서버가 함
export const CHAT_MESSAGE_LIMIT = 5

// 메시지 한 개의 최대 글자 수 (백엔드 검사 기준. 넘기면 400)
export const CHAT_MESSAGE_MAX_LENGTH = 500
