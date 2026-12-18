import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/features/auth/authStore'

// 소셜 로그인 성공 후 백엔드가 보내는 화면 (/auth/callback)
// 이 주소로 새로 들어오면 AuthInitializer가 재발급 → 내 정보 조회로 로그인 상태를 복구해 둠
// 여기서는 결과에 따라 이동만 함 (/home으로 보내면 온보딩 여부는 ProtectedRoute가 처리)
const AuthCallbackPage = () => {
  const isLoggedIn = useAuthStore((state) => !!state.accessToken)

  return <Navigate to={isLoggedIn ? '/home' : '/login?error=OAUTH_FAILED'} replace />
}

export default AuthCallbackPage
