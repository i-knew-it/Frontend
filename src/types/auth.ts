// 백엔드 UserSummary(로그인·가입 응답의 user), UserResponse(GET /users/me)가 같이 쓰는 모양
export interface User {
  id: string
  email: string
  nickname: string
  // 온보딩 완료 여부. false면 온보딩 화면으로 보냄 (가입 직후는 항상 false)
  onboardingCompleted: boolean
  // 아래 두 개는 GET /users/me 응답에만 있음
  provider?: 'EMAIL' | 'GOOGLE' | 'KAKAO'
  timezone?: string
}

// POST /auth/login, POST /auth/signup 응답
export interface AuthResponse {
  accessToken: string
  user: User
}
