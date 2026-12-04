import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChatStreamError, getChatHistory, streamChatMessage } from '@/api/chat'
import { useAuthStore } from '@/stores/authStore'
import type { ChatHistoryResponse } from '@/types/chat'

const DEFAULT_ERROR_MESSAGE = '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'

// 사용자 ID를 키에 넣어, 다른 계정의 대화가 섞이지 않게 함
export const chatKey = (answerId: string, userId: string | undefined) => ['answers', answerId, 'chat', userId]

// 지금 보내서 답을 받고 있는 질문. scope는 "어느 계정의 어느 답변"인지 (다른 답변·계정으로 바뀌면 보여 주지 않음)
interface PendingChat {
  scope: string
  question: string
  reply: string
}

interface ChatError {
  scope: string
  message: string
  // 질문 횟수를 다 쓴 경우 (서버가 알려 줌)
  limitReached: boolean
}

// 답변에 대해 AI와 나누는 대화 (이전 대화 조회 + 질문 보내고 답 받기)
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

  // 질문을 보내고 답을 받아 옴. 실패해서 입력창에 글을 되돌려 줘야 하면 true
  const send = async (content: string): Promise<boolean> => {
    if (!userId || !id || sendingRef.current) return false
    sendingRef.current = true

    const controller = new AbortController()
    abortRef.current = controller
    const requestKey = key
    let reply = ''

    setError(null)
    setPending({ scope, question: content, reply })

    try {
      await streamChatMessage(id, content, {
        signal: controller.signal,
        onDelta: (text) => {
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
          { id: `local-user-${now}`, role: 'user', content, createdAt: now },
          { id: `local-assistant-${now}`, role: 'assistant', content: reply, createdAt: now },
        ],
      }))
      return false
    } catch (e) {
      // 화면을 벗어나 일부러 멈춘 경우
      if (controller.signal.aborted) return false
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
        // 서버에는 저장됐을 수 있어서(횟수도 차감될 수 있음) 성공·실패와 상관없이 최신 대화로 맞춤
        void queryClient.invalidateQueries({ queryKey: requestKey })
      }
    }
  }

  return { history, pending, error, isSending: pending !== null, send }
}
