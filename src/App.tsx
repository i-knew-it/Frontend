import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AuthInitializer from '@/components/layout/AuthInitializer'
import MobileFrame from '@/components/layout/MobileFrame'
import ProtectedRoute from '@/components/layout/ProtectedRoute'
import PublicRoute from '@/components/layout/PublicRoute'
import AuthCallbackPage from '@/features/auth/pages/AuthCallbackPage'
import LoginPage from '@/features/auth/pages/LoginPage'
import SignUpPage from '@/features/auth/pages/SignUpPage'
import OnboardingPage from '@/features/onboarding/pages/OnboardingPage'
import HomePage from '@/features/home/pages/HomePage'
import TodayQuestionPage from '@/features/question/pages/TodayQuestionPage'

const App = () => {
  return (
    <BrowserRouter>
      <MobileFrame>
        <AuthInitializer>
          <Routes>
            {/* 로그인 안 한 사용자만 */}
            <Route element={<PublicRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignUpPage />} />
            </Route>

            {/* 로그인한 사용자만 */}
            <Route element={<ProtectedRoute />}>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/home" element={<HomePage />} />
              <Route path="/question" element={<TodayQuestionPage />} />
              {/* 예전 피드백 화면 주소: 이제 질문 대화 화면 하나로 합쳐짐 */}
              <Route path="/answers/:answerId" element={<Navigate to="/question" replace />} />
            </Route>

            {/* 소셜 로그인 후 돌아오는 화면 (로그인 여부와 상관없이 들어올 수 있어야 함) */}
            <Route path="/auth/callback" element={<AuthCallbackPage />} />

            {/* 그 외 주소는 /home으로 (로그인 안 했으면 다시 /login으로 감) */}
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </AuthInitializer>
      </MobileFrame>
    </BrowserRouter>
  )
}

export default App
