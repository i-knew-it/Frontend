import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { completeAnswer, editAnswer, getFeedback, retryFeedback } from '@/features/answer/api'
import { useAuthStore } from '@/features/auth/authStore'
import { ME_KEY } from '@/features/auth/hooks/useMe'
import { useChatContextStore } from '@/features/chat/chatContextStore'
import { chatKey } from '@/features/chat/hooks/useChat'
import type { ChatHistoryResponse } from '@/features/chat/types'
import { TODAY_QUESTION_KEY } from '@/features/question/queryKeys'
import type { FeedbackResponse } from '@/features/answer/types'

// 분석 중(PENDING)일 때 결과를 다시 확인하는 간격
const POLL_INTERVAL_MS = 2000

// 사용자 ID를 키에 넣어, 다른 계정의 피드백이 섞이지 않게 함
export const feedbackKey = (answerId: string, userId: string | undefined) => ['answers', answerId, 'feedback', userId]

// 답변의 AI 피드백
// 분석 중이면 결과가 나올 때까지 주기적으로 다시 확인하고, 완료·실패가 되면 멈춤
export const useAnswerFeedback = (answerId: string) => {
  const userId = useAuthStore((state) => state.user?.id)

  return useQuery({
    queryKey: feedbackKey(answerId, userId),
    queryFn: ({ signal }) => getFeedback(answerId, signal),
    enabled: !!userId && !!answerId,
    refetchInterval: (query) => (query.state.data?.feedbackStatus === 'PENDING' ? POLL_INTERVAL_MS : false),
  })
}

// 분석 실패한 답변 다시 시도
export const useRetryFeedback = (answerId: string) => {
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.id)
  const key = feedbackKey(answerId, userId)

  return useMutation({
    mutationFn: () => retryFeedback(answerId),
    // 응답이 PENDING이라 캐시에 넣으면 위 조회가 다시 주기적으로 확인을 시작함
    // 재시도 전에 시작된 조회가 늦게 도착해 FAILED로 덮어쓰지 못하게, 진행 중인 조회를 먼저 취소
    onSuccess: async (data) => {
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData(key, data)
    },
    // 이미 다시 분석 중이거나 횟수를 다 쓴 경우 등: 최신 상태를 다시 받아 화면을 맞춤
    onError: () => void queryClient.invalidateQueries({ queryKey: key }),
    // 오늘의 질문 응답에도 피드백 상태가 들어 있어서 함께 새로 받음
    onSettled: () => void queryClient.invalidateQueries({ queryKey: TODAY_QUESTION_KEY }),
  })
}

// 답변 수정 (서버가 AI 분석을 처음부터 다시 시작함)
export const useEditAnswer = (answerId: string) => {
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.id)
  const key = feedbackKey(answerId, userId)

  return useMutation({
    mutationFn: (content: string) => editAnswer(answerId, { content }),
    // 응답이 새 내용의 PENDING이라 캐시에 넣으면 화면이 바로 "분석 중"이 되고 주기적 확인이 다시 시작됨
    // 수정 전에 시작된 조회가 늦게 도착해 옛 피드백으로 덮어쓰지 못하게, 진행 중인 조회를 먼저 취소
    onSuccess: async (data) => {
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData(key, data)
      // 서버가 이 답변의 AI 채팅을 지우므로 화면의 옛 대화도 바로 비움 (다시 받기에 실패해도 옛 대화가 남지 않게)
      // 진행 중인 대화 조회가 늦게 도착해 되살리지 못하게 먼저 취소
      await queryClient.cancelQueries({ queryKey: chatKey(answerId, userId) })
      queryClient.setQueryData<ChatHistoryResponse>(chatKey(answerId, userId), { messages: [] })
      // 지워진 대화에 묶인 전송 상태(저장 여부 불확실 등)도 버리게 알림
      useChatContextStore.getState().resetAnswerChat(answerId)
    },
    // 이미 학습을 완료한 경우 등: 최신 상태를 다시 받아 화면을 맞춤
    onError: () => void queryClient.invalidateQueries({ queryKey: key }),
    onSettled: () => {
      // 오늘의 질문 응답에도 피드백 상태가 들어 있어서 함께 새로 받음
      void queryClient.invalidateQueries({ queryKey: TODAY_QUESTION_KEY })
      // 응답을 못 받았어도 서버에서는 수정되어 대화가 지워졌을 수 있으니, 성공·실패와 상관없이 최신 대화로 맞춤
      void queryClient.invalidateQueries({ queryKey: chatKey(answerId, userId) })
    },
  })
}

// 학습 완료
export const useCompleteLearning = (answerId: string) => {
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.id)
  const key = feedbackKey(answerId, userId)

  return useMutation({
    mutationFn: () => completeAnswer(answerId),
    // 화면의 피드백 데이터를 "완료함"으로 바꿔서 버튼이 사라지게 함
    onSuccess: () => {
      queryClient.setQueryData<FeedbackResponse>(key, (old) => (old ? { ...old, learningCompleted: true } : old))
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: key })
      // 오늘의 질문 응답에도 완료 여부가 들어 있음
      void queryClient.invalidateQueries({ queryKey: TODAY_QUESTION_KEY })
      // 학습을 마치면 연속 학습 일수가 바뀜
      void queryClient.invalidateQueries({ queryKey: ME_KEY })
    },
  })
}
