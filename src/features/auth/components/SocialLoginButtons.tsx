import { Button } from '@/components/ui/button'

type Provider = 'google' | 'kakao'

// 소셜 로그인은 fetch가 아니라 브라우저 이동으로 시작 (백엔드가 각 서비스 로그인 화면으로 보냄)
// 카카오 시작 주소는 Google과 같은 규칙으로 가정 → 백엔드 확인 필요
const startSocialLogin = (provider: Provider) => {
  window.location.href = `${import.meta.env.VITE_API_BASE_URL}/auth/oauth2/authorize/${provider}`
}

const SocialLoginButtons = () => {
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        또는
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={() => startSocialLogin('google')}
      >
        Google로 계속하기
      </Button>
      {/* 카카오 디자인 가이드: 배경 #FEE500, 글자 검정 85% */}
      <Button
        type="button"
        size="lg"
        className="w-full bg-[#FEE500] text-black/85 hover:bg-[#FEE500]/90"
        onClick={() => startSocialLogin('kakao')}
      >
        카카오로 계속하기
      </Button>
    </div>
  )
}

export default SocialLoginButtons
