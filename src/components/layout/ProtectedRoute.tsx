import { matchPath, Navigate, Outlet, useLocation } from 'react-router-dom'
import FloatingChat from '@/features/chat/components/FloatingChat'
import { useAuthStore } from '@/features/auth/authStore'
import { useChatContextStore } from '@/features/chat/chatContextStore'
import PushTokenRegistrar from '@/features/notification/components/PushTokenRegistrar'

// 로그인한 사용자만 들어올 수 있는 페이지
// 토큰이 없으면 /login으로 보냄
// 온보딩은 최초 1회만: 안 했으면 /onboarding으로, 했으면 /onboarding에 못 들어감
const ProtectedRoute = () => {
  // 훅으로 구독 → 토큰이 바뀌면 이 컴포넌트가 다시 렌더링됨
  const isLoggedIn = useAuthStore((state) => !!state.accessToken)
  const onboardingCompleted = useAuthStore((state) => state.user?.onboardingCompleted)
  // 화면 아래에 답변 입력칸이 붙어 있으면 채팅 버튼이 입력칸 위로 올라가므로 페이지 여백이 필요 없음
  const hasBottomInput = useChatContextStore((state) => state.hasBottomInput)
  const { pathname } = useLocation()

  if (!isLoggedIn) return <Navigate to="/login" replace />

  // 라우터는 /onboarding/, /ONBOARDING도 같은 화면으로 보므로 같은 방식으로 비교
  const isOnboardingPage = matchPath('/onboarding', pathname) !== null
  if (!onboardingCompleted && !isOnboardingPage) return <Navigate to="/onboarding" replace />
  if (onboardingCompleted && isOnboardingPage) return <Navigate to="/home" replace />

  // 떠 있는 채팅 버튼(56px + 아래 여백 24px)이 페이지 맨 아래 내용(다음·저장 버튼 등)을 가리지 않게
  // 버튼이 있는 화면에는 그만큼 아래 여백을 더 줌. 인쇄할 때는 버튼이 숨으므로 여백도 뺌
  const reservesChatButtonSpace = !isOnboardingPage && !hasBottomInput

  return (
    <>
      <div className={reservesChatButtonSpace ? 'pb-20 print:pb-0' : undefined}>
        <Outlet />
      </div>
      {/* 온보딩 중에는 아직 질문할 게 없어서 띄우지 않음
          노트를 PDF로 저장(인쇄)할 때는 떠 있는 채팅 버튼이 찍히지 않게 숨김 */}
      {!isOnboardingPage && (
        <div className="print:hidden">
          <FloatingChat />
        </div>
      )}
      {/* 알림 권한이 이미 허용돼 있으면 접속할 때마다 푸시 토큰을 갱신 (온보딩 전에는 알림 설정을 쓸 수 없음) */}
      {!isOnboardingPage && <PushTokenRegistrar />}
    </>
  )
}

export default ProtectedRoute
