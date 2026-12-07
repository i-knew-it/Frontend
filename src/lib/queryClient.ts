import { QueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { useAuthStore } from '@/features/auth/authStore'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 4xx(권한 없음, 잘못된 요청 등)는 다시 해도 결과가 같으니 재시도하지 않음
      // 네트워크 오류·5xx만 1번 더 시도
      retry: (failureCount, error) => {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined
        if (status !== undefined && status < 500) return false
        return failureCount < 1
      },
    },
  },
})

// 로그아웃하거나 다른 계정이 되면 진행 중인 요청을 취소하고 캐시를 비움
// (이전 계정의 데이터가 남거나, 늦게 도착한 응답이 다시 저장되지 않게)
useAuthStore.subscribe((state, prevState) => {
  if (state.user?.id !== prevState.user?.id) {
    void queryClient.cancelQueries()
    queryClient.clear()
  }
})
