import axios from 'axios'

// 백엔드 에러 응답 형식: { "error": { "code": "...", "message": "..." } }
interface ApiErrorBody {
  error?: { code?: string; message?: string }
}

// 서버 문구가 없을 때(네트워크 오류 등) 보여 주는 기본 문구
export const DEFAULT_ERROR_MESSAGE = '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'

// 분기용 에러 코드 (예: EMAIL_ALREADY_EXISTS)
export const getApiErrorCode = (error: unknown): string | undefined =>
  axios.isAxiosError<ApiErrorBody>(error) ? error.response?.data?.error?.code : undefined

// 429 응답의 Retry-After 헤더(초). 없거나 숫자가 아니면 undefined
export const getRetryAfterSeconds = (error: unknown): number | undefined => {
  if (!axios.isAxiosError(error)) return undefined
  const seconds = Number(error.response?.headers?.['retry-after'])
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : undefined
}

// 화면에 보여줄 문구
// 서버 message는 한국어라 그대로 쓰고, 없으면(네트워크 오류 등) 기본 문구
export const getApiErrorMessage = (error: unknown): string =>
  (axios.isAxiosError<ApiErrorBody>(error) && error.response?.data?.error?.message) ||
  DEFAULT_ERROR_MESSAGE
