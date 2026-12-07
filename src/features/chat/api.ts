import { apiClient, refreshAccessToken } from '@/api/client'
import { useAuthStore } from '@/features/auth/authStore'
import type { ChatErrorEvent, ChatHistoryResponse, ChatMessage, ChatTokenEvent } from '@/features/chat/types'
import { createSseParser } from '@/features/chat/sse'

const baseURL = import.meta.env.VITE_API_BASE_URL
const DEFAULT_ERROR_MESSAGE = '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'

// 채팅 요청이 실패한 이유. code는 서버 에러 코드(CHAT_LIMIT_EXCEEDED, AI_CHAT_FAILED 등)
export class ChatStreamError extends Error {
  code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'ChatStreamError'
    this.code = code
  }
}

// 채팅 주소. answerId가 있으면 그 답변에 대한 채팅, null이면 자유 채팅 (사용자당 대화 하나)
const chatPath = (answerId: string | null) => (answerId ? `/answers/${encodeURIComponent(answerId)}/chat` : '/chat')

// 서버는 role을 대문자(USER, ASSISTANT)로 내려 주므로 화면에서 쓰는 소문자로 맞춤
const normalizeMessage = (message: ChatMessage): ChatMessage => ({
  ...message,
  role: String(message.role).toLowerCase() === 'user' ? 'user' : 'assistant',
})

// 이전 대화 (닫았다 다시 열어도 서버에 저장돼 있음. 자유 채팅은 최근 50개)
export const getChatHistory = async (answerId: string | null, signal?: AbortSignal): Promise<ChatHistoryResponse> => {
  const res = await apiClient.get<ChatHistoryResponse>(chatPath(answerId), { signal })
  return { messages: res.data.messages.map(normalizeMessage) }
}

interface StreamOptions {
  signal?: AbortSignal
  // AI가 쓰는 글자 조각이 올 때마다 부름
  onToken: (text: string) => void
}

// 스트림이 done 없이 끝났을 때의 코드 (서버에는 저장됐을 수 있어서 호출하는 쪽이 대화를 다시 받아 확인해야 함)
export const STREAM_INCOMPLETE = 'STREAM_INCOMPLETE'

// AI와 대화하고, AI의 답을 스트리밍으로 받음. answerId가 있으면 AI가 그 답변·피드백을 읽고 답하고, null이면 자유 채팅
// 끝나면 저장된 AI 메시지를 돌려줌. 서버가 done에 메시지를 담아 주지 않는 형식이면 null (호출하는 쪽이 대화를 다시 받아 맞춤)
// 응답이 text/event-stream이고 POST라서 axios·EventSource는 못 쓰고 fetch로 직접 읽음
// 스트림이 시작되기 전의 실패는 JSON 에러: 400 VALIDATION_ERROR, 403 FORBIDDEN, 409 FEEDBACK_NOT_READY·CHAT_LIMIT_EXCEEDED,
// 429 TOO_MANY_REQUESTS(이미 진행 중인 대화가 있음)·CHAT_DAILY_LIMIT_EXCEEDED(자유 채팅 하루 횟수 초과), 503 AI_CHAT_FAILED(서버가 바쁨). 시작된 뒤의 실패는 error 이벤트
export const streamChatMessage = async (
  answerId: string | null,
  content: string,
  { signal, onToken }: StreamOptions,
): Promise<ChatMessage | null> => {
  const url = `${baseURL}${chatPath(answerId)}`
  const startUserId = useAuthStore.getState().user?.id

  const send = (token: string | null) =>
    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ content }),
      signal,
    })

  const sentToken = useAuthStore.getState().accessToken
  let response = await send(sentToken)

  // 토큰이 만료됐으면 재발급 후 한 번만 다시 보냄 (apiClient의 401 처리와 같은 규칙)
  if (response.status === 401) {
    // 보낸 뒤 로그아웃·다른 계정 로그인이 있었다면 다시 보내지 않음
    if (useAuthStore.getState().user?.id !== startUserId) throw new ChatStreamError(DEFAULT_ERROR_MESSAGE)

    const currentToken = useAuthStore.getState().accessToken
    let token: string
    if (currentToken && currentToken !== sentToken) {
      // 그 사이 다른 요청이 이미 재발급을 끝냄
      token = currentToken
    } else {
      try {
        token = await refreshAccessToken()
      } catch {
        // 재발급 실패 → 로그아웃 상태로. 단, 그 사이 다른 계정으로 로그인했다면 그 계정은 건드리지 않음
        const { user, clearAuth } = useAuthStore.getState()
        if (user?.id === startUserId) clearAuth()
        throw new ChatStreamError('로그인이 만료되었어요. 다시 로그인해 주세요.')
      }
    }
    if (useAuthStore.getState().user?.id !== startUserId) throw new ChatStreamError(DEFAULT_ERROR_MESSAGE)
    response = await send(token)
  }

  if (!response.ok) {
    // 백엔드 에러 형식: { "error": { "code": "...", "message": "..." } }
    const body = (await response.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null
    throw new ChatStreamError(body?.error?.message ?? DEFAULT_ERROR_MESSAGE, body?.error?.code)
  }
  if (!response.body) throw new ChatStreamError(DEFAULT_ERROR_MESSAGE)

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  const result: { finished: boolean; saved: ChatMessage | null } = { finished: false, saved: null }

  const parser = createSseParser(({ event, data }) => {
    let payload: unknown
    try {
      payload = JSON.parse(data)
    } catch {
      return // 알 수 없는 줄은 건너뜀
    }
    // 이벤트 이름(event: token)으로 구분하는 형식과 data 안의 type(delta)으로 구분하는 형식 둘 다 읽음
    const kind = event !== 'message' ? event : (payload as { type?: string } | null)?.type
    if (kind === 'token' || kind === 'delta') {
      const { text, content } = payload as ChatTokenEvent
      onToken(text ?? content ?? '')
    } else if (kind === 'done') {
      result.finished = true
      // 저장된 AI 메시지가 같이 오면 그대로 씀
      const message = payload as Partial<ChatMessage> | null
      if (message?.id && message.role && typeof message.content === 'string') result.saved = normalizeMessage(message as ChatMessage)
    } else if (kind === 'error') {
      const { code, message } = (payload ?? {}) as ChatErrorEvent
      throw new ChatStreamError(message ?? DEFAULT_ERROR_MESSAGE, code ?? 'AI_CHAT_FAILED')
    }
  })

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      // stream: true → 한글처럼 글자 하나가 두 조각에 나뉘어 와도 깨지지 않음
      parser.push(decoder.decode(value, { stream: true }))
    }
    parser.push(decoder.decode())
    parser.flush()
  } catch (error) {
    // 일부러 멈춘 경우와 서버가 알려 준 실패는 그대로 전달
    if (signal?.aborted || error instanceof ChatStreamError) throw error
    // 그 밖의 읽기 실패(연결 끊김 등)는 서버에 저장됐을 수 있으므로, 호출하는 쪽이 저장 여부를 먼저 확인하게 함
    throw new ChatStreamError('답변을 받는 중 연결이 끊겼어요.', STREAM_INCOMPLETE)
  } finally {
    void reader.cancel().catch(() => undefined)
  }

  // done 없이 끝났다면 중간에 끊긴 것
  if (!result.finished) throw new ChatStreamError('답변을 받는 중 연결이 끊겼어요.', STREAM_INCOMPLETE)
  return result.saved
}
