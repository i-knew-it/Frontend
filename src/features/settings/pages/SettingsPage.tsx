import { Link } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import { useMe } from '@/features/auth/hooks/useMe'

const PROVIDER_LABELS = {
  EMAIL: '이메일로 가입',
  GOOGLE: '구글로 가입',
  KAKAO: '카카오로 가입',
} as const

const MENU = [
  { to: '/settings/study', title: '학습 설정', description: '공부할 분야와 분야별 수준' },
  { to: '/settings/notifications', title: '알림 설정', description: '오늘의 질문 알림과 받을 시각' },
]

// 설정 (/settings): 설정 화면들로 가는 목록과 계정 정보
const SettingsPage = () => {
  const { data: me, isPending, isError, error, refetch } = useMe()

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/mypage" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 마이페이지
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">설정</h1>
      </header>

      <nav aria-label="설정 메뉴" className="grid gap-3">
        {MENU.map((item) => (
          <Link key={item.to} to={item.to} className="grid gap-1 rounded-3xl border border-border p-5 hover:bg-muted">
            <span className="font-medium">{item.title}</span>
            <span className="text-sm text-muted-foreground">{item.description}</span>
          </Link>
        ))}
      </nav>

      <section className="grid gap-1 rounded-3xl border border-border p-5">
        <h2 className="font-medium">계정</h2>
        {/* 받아 둔 정보가 있으면 다시 받다가 실패해도 그대로 보여 줌 */}
        {me && (
          <p className="text-sm text-muted-foreground">
            {me.email}
            {me.provider && ` · ${PROVIDER_LABELS[me.provider]}`}
          </p>
        )}
        {isPending && <div className="h-5 w-48 animate-pulse rounded bg-muted" aria-label="불러오는 중" />}
        {isError && !me && <ErrorRetry error={error} onRetry={() => void refetch()} />}
      </section>

      <Link to="/settings/delete-account" className="w-fit text-sm text-muted-foreground underline underline-offset-4">
        회원 탈퇴
      </Link>
    </main>
  )
}

export default SettingsPage
