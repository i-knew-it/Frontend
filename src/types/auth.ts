// 노션 "인증 API 연동 안내" 기준
// 로그인·가입 응답의 user와 GET /users/me 응답이 같이 쓰는 모양
export interface User {
  id: string
  email: string
  nickname: string
  // 온보딩 완료 여부. false면 온보딩 화면으로 보냄
  // (로그인·가입 응답에는 백엔드가 추가 예정)
  onboardingCompleted: boolean
  // 아래 두 개는 GET /users/me 응답에만 있음
  provider?: 'EMAIL' | 'GOOGLE'
  timezone?: string
}

// POST /auth/login, POST /auth/signup 응답
export interface AuthResponse {
  accessToken: string
  user: User
}
