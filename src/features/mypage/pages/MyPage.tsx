import { Link } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import FormError from '@/components/common/FormError'
import { Button } from '@/components/ui/button'
import { useLogout } from '@/features/auth/hooks/useLogout'
import { useMe } from '@/features/auth/hooks/useMe'
import FieldStats from '@/features/mypage/components/FieldStats'
import GrassChart from '@/features/mypage/components/GrassChart'
import ProfileSection from '@/features/mypage/components/ProfileSection'
import { useUserStats } from '@/features/mypage/hooks/useMyPage'

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="grid gap-4 rounded-3xl border border-border p-5">
    <h2 className="font-semibold">{title}</h2>
    {children}
  </section>
)

// 마이페이지 (/mypage): 프로필, 학습 현황(숫자·잔디·분야별 성취도), 설정·계정 메뉴
const MyPage = () => {
  const me = useMe()
  const stats = useUserStats()
  const { handleLogout, isLoggingOut, error: logoutError } = useLogout()

  const tiles = stats.data && [
    { label: '학습한 날', value: `${stats.data.totalLearnedDays}일` },
    { label: '연속 학습', value: `${stats.data.streak.current}일`, sub: `최장 ${stats.data.streak.longest}일` },
    { label: '제출한 답변', value: `${stats.data.totalAnswers}개` },
  ]

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/home" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 홈
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">마이페이지</h1>
      </header>

      {/* 받아 둔 정보가 있으면 다시 받다가 실패해도 그대로 보여 줌 */}
      {me.data && <ProfileSection me={me.data} />}
      {me.isPending && <div className="h-28 animate-pulse rounded-3xl bg-muted" aria-label="불러오는 중" />}
      {me.isError && !me.data && <ErrorRetry error={me.error} onRetry={() => void me.refetch()} />}

      <Section title="학습 현황">
        {tiles && (
          <dl className="grid grid-cols-3 gap-2">
            {tiles.map((tile) => (
              <div key={tile.label} className="grid gap-1 rounded-2xl bg-muted p-3 text-center">
                <dt className="text-xs text-muted-foreground">{tile.label}</dt>
                <dd className="text-lg font-semibold">{tile.value}</dd>
                {tile.sub && <dd className="text-xs text-muted-foreground">{tile.sub}</dd>}
              </div>
            ))}
          </dl>
        )}
        {stats.isPending && <div className="h-20 animate-pulse rounded-2xl bg-muted" aria-label="불러오는 중" />}
        {stats.isError && !stats.data && <ErrorRetry error={stats.error} onRetry={() => void stats.refetch()} />}
      </Section>

      <Section title="학습 잔디">
        <GrassChart />
      </Section>

      {stats.data && (
        <Section title="분야별 성취도">
          <FieldStats fields={stats.data.fields} weakFields={stats.data.weakFields} />
        </Section>
      )}

      <nav aria-label="계정 메뉴" className="grid gap-3">
        <Link to="/notes/export" className="grid gap-1 rounded-3xl border border-border p-5 hover:bg-muted">
          <span className="font-medium">학습 노트 PDF로 저장</span>
          <span className="text-sm text-muted-foreground">완성된 노트를 날짜순으로 모아 한 파일로 저장해요</span>
        </Link>
        <Link to="/settings" className="grid gap-1 rounded-3xl border border-border p-5 hover:bg-muted">
          <span className="font-medium">설정</span>
          <span className="text-sm text-muted-foreground">학습 설정, 알림 설정, 회원 탈퇴</span>
        </Link>
        {/* 비밀번호가 있는 건 이메일로 가입한 계정뿐 */}
        {me.data?.provider === 'EMAIL' && (
          <Link to="/mypage/password" className="grid gap-1 rounded-3xl border border-border p-5 hover:bg-muted">
            <span className="font-medium">비밀번호 변경</span>
            <span className="text-sm text-muted-foreground">바꾸면 다른 기기에서는 로그아웃돼요</span>
          </Link>
        )}
        <Link to="/terms" className="w-fit px-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
          이용약관
        </Link>
      </nav>

      <div className="grid gap-2">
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

export default MyPage
