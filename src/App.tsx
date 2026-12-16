import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AuthInitializer from '@/components/layout/AuthInitializer'
import MobileFrame from '@/components/layout/MobileFrame'
import ProtectedRoute from '@/components/layout/ProtectedRoute'
import PublicRoute from '@/components/layout/PublicRoute'
import AuthCallbackPage from '@/features/auth/pages/AuthCallbackPage'
import ForgotPasswordPage from '@/features/auth/pages/ForgotPasswordPage'
import LoginPage from '@/features/auth/pages/LoginPage'
import ResetPasswordPage from '@/features/auth/pages/ResetPasswordPage'
import RestoreAccountPage from '@/features/auth/pages/RestoreAccountPage'
import SignUpPage from '@/features/auth/pages/SignUpPage'
import OnboardingPage from '@/features/onboarding/pages/OnboardingPage'
import HomePage from '@/features/home/pages/HomePage'
import HistoryPage from '@/features/history/pages/HistoryPage'
import StudyCardsPage from '@/features/card/pages/StudyCardsPage'
import MyPage from '@/features/mypage/pages/MyPage'
import ChangePasswordPage from '@/features/mypage/pages/ChangePasswordPage'
import NotesExportPage from '@/features/note/pages/NotesExportPage'
import TermsPage from '@/features/legal/pages/TermsPage'
import NotePage from '@/features/note/pages/NotePage'
import NotificationSettingsPage from '@/features/notification/pages/NotificationSettingsPage'
import DeleteAccountPage from '@/features/settings/pages/DeleteAccountPage'
import SettingsPage from '@/features/settings/pages/SettingsPage'
import StudySettingsPage from '@/features/settings/pages/StudySettingsPage'
import TodayQuestionPage from '@/features/question/pages/TodayQuestionPage'
import GroupsPage from '@/features/group/pages/GroupsPage'
import CreateGroupPage from '@/features/group/pages/CreateGroupPage'
import JoinGroupPage from '@/features/group/pages/JoinGroupPage'
import GroupDetailPage from '@/features/group/pages/GroupDetailPage'
import GroupManagePage from '@/features/group/pages/GroupManagePage'
import GroupRankingPage from '@/features/group/pages/GroupRankingPage'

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
              <Route path="/restore-account" element={<RestoreAccountPage />} />
            </Route>

            {/* 로그인한 사용자만 */}
            <Route element={<ProtectedRoute />}>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/home" element={<HomePage />} />
              <Route path="/question" element={<TodayQuestionPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/cards" element={<StudyCardsPage />} />
              {/* 스터디 그룹: new·join은 :groupId보다 먼저 (그룹 ID로 읽히지 않게) */}
              <Route path="/groups" element={<GroupsPage />} />
              <Route path="/groups/new" element={<CreateGroupPage />} />
              <Route path="/groups/join" element={<JoinGroupPage />} />
              <Route path="/groups/rankings" element={<GroupRankingPage />} />
              <Route path="/groups/:groupId" element={<GroupDetailPage />} />
              <Route path="/groups/:groupId/manage" element={<GroupManagePage />} />
              <Route path="/notes/export" element={<NotesExportPage />} />
              <Route path="/notes/:answerId" element={<NotePage />} />
              <Route path="/mypage" element={<MyPage />} />
              <Route path="/mypage/password" element={<ChangePasswordPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/settings/study" element={<StudySettingsPage />} />
              <Route path="/settings/notifications" element={<NotificationSettingsPage />} />
              <Route path="/settings/delete-account" element={<DeleteAccountPage />} />
              {/* 예전 피드백 화면 주소: 이제 질문 대화 화면 하나로 합쳐짐 */}
              <Route path="/answers/:answerId" element={<Navigate to="/question" replace />} />
            </Route>

            {/* 소셜 로그인 후 돌아오는 화면 (로그인 여부와 상관없이 들어올 수 있어야 함) */}
            <Route path="/auth/callback" element={<AuthCallbackPage />} />

            {/* 비밀번호 찾기·재설정 화면 (메일 링크를 로그인한 상태로 열 수도 있고, 링크가 만료되면 찾기 화면으로 안내하므로 둘 다 막히면 안 됨) */}
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* 이용약관 (가입 전에도 볼 수 있어야 함) */}
            <Route path="/terms" element={<TermsPage />} />

            {/* 그 외 주소는 /home으로 (로그인 안 했으면 다시 /login으로 감) */}
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </AuthInitializer>
      </MobileFrame>
    </BrowserRouter>
  )
}

export default App
