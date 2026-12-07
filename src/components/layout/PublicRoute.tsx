import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/features/auth/authStore'

// 로그인 안 한 사용자용 페이지 (로그인, 회원가입)
// 이미 로그인했으면 온보딩 여부에 따라 /home 또는 /onboarding으로 보냄
const PublicRoute = () => {
  const isLoggedIn = useAuthStore((state) => !!state.accessToken)
  const onboardingCompleted = useAuthStore((state) => state.user?.onboardingCompleted)

  if (isLoggedIn) return <Navigate to={onboardingCompleted ? '/home' : '/onboarding'} replace />

  return <Outlet />
}

export default PublicRoute
