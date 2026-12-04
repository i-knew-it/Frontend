// 답변 하나당 AI에게 물어볼 수 있는 횟수 (백엔드가 정한 값. 넘기면 409 CHAT_LIMIT_EXCEEDED)
// 화면에서는 남은 횟수 안내와 입력창 비활성화에만 쓰고, 최종 판단은 서버가 함
export const CHAT_MESSAGE_LIMIT = 5
