import { registerFcmToken } from '@/features/notification/api'
import { storeDeviceToken } from '@/features/notification/deviceToken'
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
  const registration = await navigator.serviceWorker.register(SERVICE_WORKER_PATH)
  const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration })
  if (!token) throw new Error('FCM 토큰을 받지 못했어요.')
  return token
}

// 토큰을 받아 서버에 등록하고, 로그아웃 때 지울 수 있게 기억해 둠
export const registerPushToken = async (): Promise<void> => {
  const token = await issueToken()
  await registerFcmToken({ token, deviceInfo: navigator.userAgent.slice(0, 255) })
  storeDeviceToken(token)
}
