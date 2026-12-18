// 연속 학습(스트릭) (백엔드 StreakResponse)
export interface Streak {
  // 지금 이어지고 있는 연속 일수. 마지막 학습일이 오늘이나 어제일 때만 값이 있고, 하루 넘게 쉬었으면 0
  current: number
  // 최장 기록
  longest: number
  // 오늘 학습을 완료했는지
  learnedToday: boolean
}

// 백엔드 UserSummary(로그인·가입 응답의 user), UserResponse(GET /users/me)가 같이 쓰는 모양
export interface User {
  id: string
  email: string
  nickname: string
  // 온보딩 완료 여부. false면 온보딩 화면으로 보냄 (가입 직후는 항상 false)
  onboardingCompleted: boolean
  // 아래 네 개는 GET /users/me 응답에만 있음
  provider?: 'EMAIL' | 'GOOGLE' | 'KAKAO'
  timezone?: string
  streak?: Streak
  // 프로필 이미지 주소 (1시간 동안만 열림). 이미지가 없으면 null
  profileImageUrl?: string | null
}

// POST /auth/login, POST /auth/signup 응답
export interface AuthResponse {
  accessToken: string
  user: User
}
