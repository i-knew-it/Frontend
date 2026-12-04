import { apiClient, refreshAccessToken } from '@/api/client'
import { useAuthStore } from '@/stores/authStore'
import type { ChatHistoryResponse, ChatStreamEvent } from '@/types/chat'
import { createSseParser } from '@/utils/sse'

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

// 이 답변과 나눈 이전 대화 (닫았다 다시 열어도 서버에 저장돼 있음)
export const getChatHistory = async (answerId: string, signal?: AbortSignal): Promise<ChatHistoryResponse> => {
  const res = await apiClient.get<ChatHistoryResponse>(`/answers/${encodeURIComponent(answerId)}/chat`, { signal })
  return res.data
}

interface StreamOptions {
  signal?: AbortSignal
  // AI가 쓰는 글자 조각이 올 때마다 부름
  onDelta: (text: string) => void
}

// 답변에 대해 AI에게 질문하고, 답을 스트리밍으로 받음 (answerId의 답변과 피드백을 AI가 읽고 답함)
// 응답이 text/event-stream이고 POST라서 axios·EventSource는 못 쓰고 fetch로 직접 읽음
// 409 CHAT_LIMIT_EXCEEDED: 답변당 질문 횟수 초과, 503 AI_CHAT_FAILED: AI 호출 실패
export const streamChatMessage = async (answerId: string, content: string, { signal, onDelta }: StreamOptions) => {
  const url = `${baseURL}/answers/${encodeURIComponent(answerId)}/chat`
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
  let finished = false

  const parser = createSseParser((data) => {
    let event: ChatStreamEvent
    try {
      event = JSON.parse(data) as ChatStreamEvent
    } catch {
      return // 알 수 없는 줄은 건너뜀
    }
    if (event.type === 'delta') onDelta(event.content)
    else if (event.type === 'done') finished = true
    else if (event.type === 'error') throw new ChatStreamError(DEFAULT_ERROR_MESSAGE, 'AI_CHAT_FAILED')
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
  } finally {
    void reader.cancel().catch(() => undefined)
  }

  // done 없이 끝났다면 중간에 끊긴 것
  if (!finished) throw new ChatStreamError('답변을 받는 중 연결이 끊겼어요. 다시 시도해 주세요.')
}
