import { deleteFcmToken } from '@/features/notification/api'

// 이 기기(브라우저)에 등록한 FCM 토큰. 로그아웃할 때 서버에서 지우려고 기억해 둠
const TOKEN_STORAGE_KEY = 'fcmToken'

// 로그아웃 전 토큰 정리를 기다리는 최대 시간
// 서버가 응답하지 않아도 로그아웃이 멈추지 않게 함 (axios는 기본 제한 시간이 없어서 응답이 없으면 끝나지 않음)
const UNREGISTER_TIMEOUT_MS = 5000

export const getStoredDeviceToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export const storeDeviceToken = (token: string): void => {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // 저장 공간을 못 쓰면 로그아웃 때 서버에서 못 지울 뿐, 알림 자체에는 영향 없음
  }
}

export const removeStoredDeviceToken = (): void => {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // 위와 같음
  }
}

// 진행 중인 토큰 등록. 로그아웃이 이 등록을 기다린 뒤 토큰을 지우기 위해 기억해 둠
// (기다리지 않으면 등록 응답이 로그아웃 뒤에 와서, 이전 계정의 토큰이 서버에 남고 그 알림이 이 기기로 옴)
let pendingRegistration: Promise<void> | null = null

// 토큰 등록 작업을 진행 중인 등록으로 기억해 두고 그대로 돌려줌
export const trackRegistration = (registration: Promise<void>): Promise<void> => {
  const tracked = registration.finally(() => {
    if (pendingRegistration === tracked) pendingRegistration = null
  })
  pendingRegistration = tracked
  return tracked
}

// 제한 시간이 지나면 거절되는 Promise (Promise.race로 다른 작업의 대기를 끊을 때 씀)
const rejectOnAbort = (signal: AbortSignal): Promise<never> =>
  new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(new Error('푸시 토큰 정리 시간이 지났어요.')), { once: true })
  })

// 이 기기의 토큰을 서버에서 지워, 이전 계정의 알림이 이 기기로 오지 않게 함
// 로그아웃 요청보다 먼저(Access Token이 유효할 때) 불러야 하고, 실패해도 로그아웃을 막지 않으므로 에러를 던지지 않음
export const unregisterDeviceToken = async (): Promise<void> => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), UNREGISTER_TIMEOUT_MS)
  try {
    // 진행 중인 등록이 있으면 끝날 때까지 기다린 뒤 저장소를 읽음 (등록 실패는 상관없음)
    if (pendingRegistration) {
      await Promise.race([pendingRegistration.catch(() => undefined), rejectOnAbort(controller.signal)])
    }
    const token = getStoredDeviceToken()
    if (!token) return
    await deleteFcmToken({ token }, controller.signal)
    // 서버에서 지운 것이 확인됐을 때만 기억해 둔 토큰을 지움
    // (실패했는데 지우면, 로그아웃까지 실패해 로그인이 유지된 경우 다음 로그아웃에서 삭제를 다시 시도할 수 없음)
    removeStoredDeviceToken()
  } catch {
    // 실패하거나 시간이 지나면 여기서 멈춤 (로그아웃 뒤에는 다시 지울 수 없고, 서버는 보낼 때 만료된 토큰을 알아서 정리함)
    // 기억해 둔 토큰은 남겨 두어 다음 로그아웃 때 다시 지우게 함
  } finally {
    clearTimeout(timer)
  }
}
