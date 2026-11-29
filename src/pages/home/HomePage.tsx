import { logout } from '@/api/auth'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/authStore'

const HomePage = () => {
  const nickname = useAuthStore((state) => state.user?.nickname)

  return (
    <main className="grid gap-4 p-6">
      <p>{nickname}님, 안녕하세요.</p>
      {/* 임시: 로그인 흐름 테스트용 로그아웃 버튼 */}
      <Button variant="outline" className="w-fit" onClick={() => void logout()}>
        로그아웃
      </Button>
    </main>
  )
}

export default HomePage
