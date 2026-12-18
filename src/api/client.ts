import axios, { CanceledError, type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '@/features/auth/authStore'
import { getTokenSubject } from '@/features/auth/jwt'

const baseURL = import.meta.env.VITE_API_BASE_URL

export const apiClient = axios.create({
  baseURL,
  withCredentials: true, // Refresh Token HttpOnly 쿠키 자동 전송
})

// 요청에 붙여 두는 정보
interface AuthRequestConfig extends InternalAxiosRequestConfig {
  // 같은 요청을 두 번 이상 재시도하지 않도록 표시
  _retried?: boolean
  // 이 요청을 보낸 사용자. 401로 다시 보낼 때 그 사이 계정이 바뀌었는지 확인하는 기준
  _userId?: string
}

apiClient.interceptors.request.use((config) => {
  // 컴포넌트 밖이라 훅을 못 쓰므로 getState()로 현재 값을 바로 읽음
  const { accessToken, user } = useAuthStore.getState()
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  // 처음 보낼 때만 기록 (401 뒤 다시 보낼 때는 처음 보낸 사람을 유지)
  const authConfig: AuthRequestConfig = config
  if (!authConfig._retried) {
    authConfig._userId = user?.id
  } else if (authConfig._userId !== user?.id) {
    // 다시 보내기 직전에 계정이 바뀌었다면 보내지 않음 (지금 계정의 토큰으로 이전 사람의 요청이 나가는 것 방지)
    throw new CanceledError('계정이 바뀌어 요청을 다시 보내지 않았어요.')
  }
  return config
})

// ─── Access Token 재발급 ───────────────────────────────────────

// 진행 중인 재발급 요청. 있으면 새로 보내지 않고 이 결과를 같이 기다림
// (백엔드가 Refresh Token을 매번 교체하고, 같은 토큰이 두 번 쓰이면
//  탈취로 보고 전부 로그아웃시키므로 동시에 두 번 보내면 안 됨)
let refreshPromise: Promise<string> | null = null

export const refreshAccessToken = (): Promise<string> => {
  if (!refreshPromise) {
    // 재발급을 시작한 사용자. 결과가 왔을 때 그 사이 계정이 바뀌었는지 확인하는 기준
    const startUserId = useAuthStore.getState().user?.id

    // apiClient가 아닌 기본 axios로 보냄
    // → 재발급이 401이어도 아래 인터셉터가 또 재발급을 시도하지 않음
    refreshPromise = axios
      .post<{ accessToken: string }>(`${baseURL}/auth/token/refresh`, null, {
        withCredentials: true,
      })
      .then((res) => {
        const { accessToken } = res.data
        const { user, setAccessToken, clearAuth } = useAuthStore.getState()

        // 재발급하는 사이 로그아웃·다른 계정 로그인이 있었다면 이 결과는 이전 세션 것
        // 지금 로그인한 계정은 건드리지 않고 결과만 버림
        if (user?.id !== startUserId) {
          throw new Error('계정이 바뀌어 이전 재발급 결과를 사용하지 않았어요.')
        }

        // Refresh Token 쿠키는 브라우저에 하나뿐이라, 다른 탭에서 다른 계정으로 로그인하면 바뀌어 있음
        // 그대로 쓰면 지금 사용자로 알고 다른 계정의 토큰으로 요청하게 되므로 로그아웃시킴
        // (토큰에서 사용자 ID를 못 읽으면 판단하지 않음. 형식 문제로 모두 로그아웃되는 것 방지)
        const tokenUserId = getTokenSubject(accessToken)
        if (user && tokenUserId && tokenUserId !== user.id) {
          clearAuth()
          throw new Error('다른 계정으로 로그인되어 로그아웃되었어요.')
        }
        setAccessToken(accessToken)
        return accessToken
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

// ─── 401 응답 처리 ─────────────────────────────────────────────

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original: AuthRequestConfig | undefined = error.config

    const shouldRefresh =
      error.response?.status === 401 &&
      original !== undefined &&
      !original._retried &&
      // 로그인·가입 등 /auth 요청의 401은 비밀번호 틀림 같은 의미라 재발급 대상 아님
      !original.url?.startsWith('/auth/')

    if (!shouldRefresh) return Promise.reject(error)

    // 요청을 보낸 뒤 로그아웃·다른 계정 로그인이 있었다면 다시 보내지 않음
    // (다시 보내면 지금 계정의 토큰으로 이전 사람의 요청이 처리됨. 예: 다른 사람 이름으로 답변 제출)
    const startUserId = original._userId
    if (useAuthStore.getState().user?.id !== startUserId) return Promise.reject(error)

    original._retried = true

    // 이 요청이 나간 뒤 다른 요청이 이미 재발급을 끝냈다면
    // 재발급을 또 하지 않고 새 토큰으로 한 번만 재시도
    const currentToken = useAuthStore.getState().accessToken
    if (currentToken && original.headers.Authorization !== `Bearer ${currentToken}`) {
      original.headers.Authorization = `Bearer ${currentToken}`
      return apiClient(original)
    }

    try {
      const accessToken = await refreshAccessToken()
      original.headers.Authorization = `Bearer ${accessToken}`
      return apiClient(original)
    } catch {
      // 재발급 실패 → 로그아웃 상태로. ProtectedRoute가 /login으로 보냄
      // 단, 그 사이 다른 계정으로 로그인했다면 그 계정은 로그아웃시키지 않음
      const { user, clearAuth } = useAuthStore.getState()
      if (user?.id === startUserId) clearAuth()
      return Promise.reject(error)
    }
  },
)
