import { Link } from 'react-router-dom'
import { useLogout } from '@/features/auth/hooks/useLogout'
import FormError from '@/components/common/FormError'
import StreakCard from '@/features/home/components/StreakCard'
import TodayQuestionCard from '@/features/home/components/TodayQuestionCard'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from 'cn'
import { useAuthStore } from '@/features/auth/authStore'

const HomePage = () => {
  const nickname = useAuthStore((state) => state.user?.nickname)
  const { handleLogout, isLoggingOut, error: logoutError } = useLogout()

  return (
    <main className="grid gap-4 px-6 py-8">
      <header className="mb-2">
        <p className="text-sm text-muted-foreground">아는 줄 알았어</p>
        <h1 className="mt-1 text-2xl font-semibold">{nickname}님, 오늘도 한 문제!</h1>
      </header>

      <TodayQuestionCard />
      <StreakCard />

      <Link
        to="/history"
        className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full')}
      >
        학습 기록 보기
      </Link>

      <Link
        to="/cards"
        className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full')}
      >
        스터디 카드
      </Link>

      <Link
        to="/groups"
        className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full')}
      >
        스터디 그룹
      </Link>

      <Link to="/mypage" className="w-fit text-sm text-muted-foreground underline underline-offset-4">
        마이페이지
      </Link>

      {/* 임시: 로그인 흐름 테스트용 로그아웃 버튼 */}
      <div className="mt-4 grid gap-2">
        <FormError message={logoutError} />
        <Button
          variant="ghost"
          className="w-fit text-muted-foreground"
          disabled={isLoggingOut}
          onClick={() => void handleLogout()}
        >
          {isLoggingOut ? '로그아웃 중…' : '로그아웃'}
        </Button>
      </div>
    </main>
  )
}

export default HomePage
