import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/authStore'
import { getExportedNotes, getNote, regenerateNote } from '@/features/note/api'

// 만드는 중(PENDING)일 때 다시 확인하는 간격
// 노트는 하루 한 번, 수십 초 안에 만들어지므로 몇 초마다 확인해도 요청이 많지 않음
const POLL_INTERVAL_MS = 3000

// 사용자 ID를 키에 넣어, 다른 계정의 노트가 섞이지 않게 함
export const noteKey = (answerId: string, userId: string | undefined) => ['notes', answerId, userId]

// 학습 노트
// 만드는 중이면 완성될 때까지 주기적으로 다시 확인하고, 완성·실패가 되면 멈춤
export const useNote = (answerId: string) => {
  const userId = useAuthStore((state) => state.user?.id)

  return useQuery({
    queryKey: noteKey(answerId, userId),
    queryFn: ({ signal }) => getNote(answerId, signal),
    enabled: !!userId && !!answerId,
    refetchInterval: (query) => (query.state.data?.status === 'PENDING' ? POLL_INTERVAL_MS : false),
  })
}

// 다시 만들기를 요청한 순간의 답변·사용자 (응답이 올 때까지 그대로 기억해 둠)
interface RegenerateTarget {
  answerId: string
  userId: string | undefined
}

// 실패한 노트 다시 만들기
// 응답을 기다리는 사이 뒤로 가기로 다른 답변의 노트 화면으로 바뀔 수 있어서,
// 캐시 키는 지금 화면의 값이 아니라 요청할 때 넘긴 값(target)으로 만듦 (다른 노트에 이 응답이 덮어써지지 않게)
export const useRegenerateNote = (answerId: string) => {
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.id)

  const mutation = useMutation({
    mutationFn: (target: RegenerateTarget) => regenerateNote(target.answerId),
    // 응답이 PENDING이라 캐시에 넣으면 위 조회가 다시 주기적으로 확인을 시작함
    // 요청 전에 시작된 조회가 늦게 도착해 FAILED로 덮어쓰지 못하게, 진행 중인 조회를 먼저 취소
    onSuccess: async (data, target) => {
      const key = noteKey(target.answerId, target.userId)
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData(key, data)
    },
    // 이미 만드는 중이거나 완성된 경우(409) 등: 최신 상태를 다시 받아 화면을 맞춤
    onError: (_error, target) => void queryClient.invalidateQueries({ queryKey: noteKey(target.answerId, target.userId) }),
  })

  // 화면에서는 인자 없이 부르고, 이 시점의 답변·사용자를 요청에 담아 보냄
  return { ...mutation, mutate: () => mutation.mutate({ answerId, userId }) }
}

// PDF로 저장할 완성된 노트 전체
// 키를 노트 한 개(['notes', answerId, userId])와 다르게 둠 (노트 다시 받기에 함께 휩쓸리지 않게)
export const useExportedNotes = () => {
  const userId = useAuthStore((state) => state.user?.id)

  return useQuery({
    queryKey: ['notesExport', userId],
    queryFn: ({ signal }) => getExportedNotes(signal),
    enabled: !!userId,
  })
}
