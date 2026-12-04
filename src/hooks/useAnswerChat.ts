import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChatStreamError, getChatHistory, STREAM_INCOMPLETE, streamChatMessage } from '@/api/chat'
import { useAuthStore } from '@/stores/authStore'
import type { ChatHistoryResponse } from '@/types/chat'

const DEFAULT_ERROR_MESSAGE = '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'

// 사용자 ID를 키에 넣어, 다른 계정의 대화가 섞이지 않게 함
export const chatKey = (answerId: string, userId: string | undefined) => ['answers', answerId, 'chat', userId]

// 지금 보내서 답을 받고 있는 차례. scope는 "어느 계정의 어느 답변"인지 (다른 답변·계정으로 바뀌면 보여 주지 않음)
interface PendingChat {
  scope: string
  question: string
  reply: string
}

// 서버에 저장됐는지 알 수 없는 상태 (응답이 끊겼는데 대화도 다시 받지 못함). 확인하기 전에는 다시 보내지 않음
interface UnsureChat {
  scope: string
  content: string
  askedBefore: number
}

interface ChatError {
  scope: string
  message: string
  // 질문 횟수를 다 쓴 경우 (서버가 알려 줌)
  limitReached: boolean
}

// 답변에 대해 AI와 나누는 대화 (이전 대화 조회 + 말 보내고 답 받기)
// answerId가 null이면 아직 맥락이 없는 화면이라 아무것도 하지 않음
export const useAnswerChat = (answerId: string | null) => {
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.id)
  const id = answerId ?? ''
  const key = chatKey(id, userId)
  const scope = `${userId ?? ''}:${id}`

  const history = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => getChatHistory(id, signal),
    enabled: !!userId && !!id,
  })

  const [pendingState, setPending] = useState<PendingChat | null>(null)
  const [errorState, setError] = useState<ChatError | null>(null)
  // 저장 여부를 알 수 없는 상태는 답변별로 따로 보관 (다른 답변으로 옮겨 가도, 돌아왔을 때 재전송이 막혀 있어야 함)
  const [unsureMap, setUnsureMap] = useState<Record<string, UnsureChat>>({})
  const sendingRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)

  // 다른 답변·계정으로 바뀌거나 화면이 사라지면 받던 답을 멈춤
  useEffect(() => {
    return () => {
      abortRef.current?.abort()
      sendingRef.current = false
    }
  }, [scope])

  const pending = pendingState?.scope === scope ? pendingState : null
  const error = errorState?.scope === scope ? errorState : null
  const unsure = unsureMap[scope] ?? null
  const clearUnsure = (target: string) =>
    setUnsureMap((old) => Object.fromEntries(Object.entries(old).filter(([key]) => key !== target)))

  const countUserMessages = (data: ChatHistoryResponse | undefined) =>
    data?.messages.filter((message) => message.role === 'user').length ?? 0

  // 말을 보내고 답을 받아 옴. 실패해서 입력창에 글을 되돌려 줘야 하면 true
  const send = async (content: string): Promise<boolean> => {
    // 이전 말이 저장됐는지 확인되기 전에는 보내지 않음 (같은 말이 중복 저장되어 횟수가 더 소모되는 것 방지)
    if (!userId || !id || sendingRef.current || unsure) return false
    sendingRef.current = true

    const controller = new AbortController()
    abortRef.current = controller
    const requestKey = key
    let reply = ''

    // 대화를 받는 동안에도 "보내는 중"으로 보이게 먼저 표시 (그동안 다른 질문이 제출되어 사라지는 것 방지)
    setError(null)
    setPending({ scope, question: content, reply })

    // 저장 여부를 비교할 기준(보내기 전의 내 질문 수)은 확실한 값이어야 함. 대화를 아직 못 받았다면 먼저 받고, 못 받으면 보내지 않음
    let before = queryClient.getQueryData<ChatHistoryResponse>(requestKey)
    if (!before) {
      try {
        before = await queryClient.fetchQuery({ queryKey: requestKey, queryFn: ({ signal }) => getChatHistory(id, signal), staleTime: 0 })
      } catch {
        sendingRef.current = false
        setPending((old) => (old && old.scope === scope ? null : old))
        setError({ scope, message: '대화를 불러오지 못해 보내지 못했어요. 잠시 후 다시 시도해 주세요.', limitReached: false })
        return true
      }
    }
    const askedBefore = countUserMessages(before)

    try {
      const saved = await streamChatMessage(id, content, {
        signal: controller.signal,
        onToken: (text) => {
          reply += text
          setPending((old) => (old && old.scope === scope ? { ...old, reply } : old))
        },
      })

      // 서버에서 다시 받기 전에 먼저 대화 목록에 이어 붙여서, 말풍선이 사라졌다 나타나지 않게 함
      // 진행 중인 조회가 늦게 도착해 덮어쓰지 못하게 먼저 취소
      await queryClient.cancelQueries({ queryKey: requestKey })
      const now = new Date().toISOString()
      queryClient.setQueryData<ChatHistoryResponse>(requestKey, (old) => ({
        messages: [
          ...(old?.messages ?? []),
          { id: `local-user-${now}`, role: 'user' as const, content, createdAt: now },
          // 서버가 저장된 메시지를 주지 않으면 받은 글로 임시 말풍선을 만들고, 아래 조회로 서버 값에 맞춤
          saved ?? { id: `local-assistant-${now}`, role: 'assistant' as const, content: reply, createdAt: now },
        ],
      }))
      return false
    } catch (e) {
      // 화면을 벗어나 일부러 멈춘 경우
      if (controller.signal.aborted) return false

      // 응답을 다 받은 직후에 끊기면 못 받았어도 저장됐을 수 있음 (그대로 다시 보내면 중복 저장되어 횟수가 더 소모됨)
      // 다시 보내게 하기 전에 대화를 받아 보고, 내 말이 이미 저장돼 있으면 그대로 보여 줌
      if (e instanceof ChatStreamError && e.code === STREAM_INCOMPLETE) {
        let fresh: ChatHistoryResponse
        try {
          fresh = await queryClient.fetchQuery({ queryKey: requestKey, queryFn: ({ signal }) => getChatHistory(id, signal), staleTime: 0 })
        } catch {
          // 확인하지 못했으니 "저장 안 됨"이 아니라 "알 수 없음". 확인되기 전에는 다시 보내지 못하게 함
          setUnsureMap((old) => ({ ...old, [scope]: { scope, content, askedBefore } }))
          setError({ scope, message: '답변이 끊겼고 대화를 확인하지 못했어요. 확인한 뒤 다시 보내 주세요.', limitReached: false })
          return false
        }
        if (countUserMessages(fresh) > askedBefore) return false
      }

      setError({
        scope,
        message: e instanceof ChatStreamError ? e.message : DEFAULT_ERROR_MESSAGE,
        limitReached: e instanceof ChatStreamError && e.code === 'CHAT_LIMIT_EXCEEDED',
      })
      return true
    } finally {
      if (abortRef.current === controller) {
        sendingRef.current = false
        setPending((old) => (old && old.scope === scope ? null : old))
        // 성공·실패와 상관없이 서버의 최신 대화로 맞춤 (횟수와 저장 여부는 서버가 정함)
        void queryClient.invalidateQueries({ queryKey: requestKey })
      }
    }
  }

  // 저장 여부를 다시 확인함. 저장돼 있으면 null, 저장되지 않았으면 입력창에 되돌려 줄 글을 돌려줌
  const verify = async (): Promise<string | null> => {
    const current = unsure
    if (!current) return null
    try {
      const fresh = await queryClient.fetchQuery({ queryKey: key, queryFn: ({ signal }) => getChatHistory(id, signal), staleTime: 0 })
      // 확인하는 동안 다른 답변으로 옮겨 갔더라도, 이 확인이 시작된 답변의 상태만 지움
      clearUnsure(current.scope)
      setError((old) => (old?.scope === current.scope ? null : old))
      return countUserMessages(fresh) > current.askedBefore ? null : current.content
    } catch {
      setError({ scope: current.scope, message: '대화를 확인하지 못했어요. 잠시 후 다시 확인해 주세요.', limitReached: false })
      return null
    }
  }

  return { history, pending, error, needsCheck: unsure !== null, isSending: pending !== null, send, verify }
}
