// Firebase 콘솔의 웹 앱 설정값 (.env.local / Vercel 환경 변수로 넣음, 목록은 .env.example)
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
}

// 웹 푸시 인증서 키 (Firebase 콘솔 > 클라우드 메시징 > 웹 푸시 인증서)
export const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined

// 값이 하나라도 비어 있으면 푸시 알림을 쓸 수 없는 환경으로 봄
export const isFirebaseConfigured = Object.values(firebaseConfig).every(Boolean) && !!VAPID_KEY
