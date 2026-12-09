import { registerFcmToken } from '@/features/notification/api'
import { storeDeviceToken, trackRegistration } from '@/features/notification/deviceToken'
import { firebaseConfig, isFirebaseConfigured, VAPID_KEY } from '@/features/notification/firebaseConfig'

// 푸시 알림 서비스 워커 (public/ 아래 파일, 푸시가 오면 알림을 띄우고 누르면 오늘의 질문을 엶)
const SERVICE_WORKER_PATH = '/firebase-messaging-sw.js'

// Firebase는 용량이 커서 필요할 때만 불러옴 (처음 화면 로딩에 영향을 주지 않게)

// 이 환경에서 푸시 알림을 쓸 수 있는지 (설정값이 있고, 브라우저가 지원하는지)
export const isPushAvailable = async (): Promise<boolean> => {
  if (!isFirebaseConfigured || typeof Notification === 'undefined' || !('serviceWorker' in navigator)) return false
  const { isSupported } = await import('firebase/messaging')
  return isSupported()
}

// 브라우저에서 FCM 토큰을 받음 (알림 권한이 허용돼 있어야 함)
const issueToken = async (): Promise<string> => {
  const [{ getApp, getApps, initializeApp }, { getMessaging, getToken }] = await Promise.all([
    import('firebase/app'),
    import('firebase/messaging'),
  ])
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
  await navigator.serviceWorker.register(SERVICE_WORKER_PATH)
  // 처음 등록하면 register()가 끝난 시점에도 워커가 아직 설치 중일 수 있음
  // 활성화 전에 토큰을 요청하면 푸시 구독이 실패하므로(no active Service Worker), 활성화된 registration을 기다려 넘김
  const registration = await navigator.serviceWorker.ready
  const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration })
  if (!token) throw new Error('FCM 토큰을 받지 못했어요.')
  return token
}

// 토큰을 받아 서버에 등록하고, 로그아웃 때 지울 수 있게 기억해 둠
// 진행 중인 등록으로 기억해 두어, 그사이 로그아웃하면 등록이 끝난 뒤에 토큰을 지움
export const registerPushToken = (): Promise<void> =>
  trackRegistration(
    (async () => {
      const token = await issueToken()
      await registerFcmToken({ token, deviceInfo: navigator.userAgent.slice(0, 255) })
      storeDeviceToken(token)
    })(),
  )

// 알림 권한이 이미 허용돼 있으면 토큰을 다시 등록함 (권한은 묻지 않음)
// 접속할 때(FCM 토큰은 바뀔 수 있고 서버는 만료된 토큰을 지우므로)와 로그아웃이 실패했을 때 씀
// 실패해도 화면에 알릴 일은 아니라서 에러를 던지지 않음
export const refreshPushTokenIfAllowed = async (): Promise<void> => {
  try {
    if (!(await isPushAvailable()) || Notification.permission !== 'granted') return
    await registerPushToken()
  } catch {
    // 다음에 접속할 때 다시 시도함
  }
}
