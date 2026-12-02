// JWT의 payload에서 sub(백엔드는 사용자 ID를 넣음)를 꺼냄
// 서명 검증은 하지 않음 (검증은 서버가 함). 화면 쪽 상태와 비교하는 용도로만 사용
export const getTokenSubject = (token: string): string | undefined => {
  try {
    const payload = token.split('.')[1]
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const sub: unknown = JSON.parse(json).sub
    return typeof sub === 'string' ? sub : undefined
  } catch {
    return undefined
  }
}
