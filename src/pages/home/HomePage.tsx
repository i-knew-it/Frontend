import { useState } from 'react'
import { logout } from '@/api/auth'
import FormError from '@/components/auth/FormError'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/authStore'
import { getApiErrorMessage } from '@/utils/apiError'

const HomePage = () => {
  const nickname = useAuthStore((state) => state.user?.nickname)
  const [logoutError, setLogoutError] = useState<string | null>(null)

  const handleLogout = async () => {
    setLogoutError(null)
    try {
      await logout()
    } catch (error) {
      setLogoutError(getApiErrorMessage(error))
    }
  }

  return (
    <main className="grid gap-4 p-6">
      <p>{nickname}님, 안녕하세요.</p>
      <FormError message={logoutError} />
      {/* 임시: 로그인 흐름 테스트용 로그아웃 버튼 */}
      <Button variant="outline" className="w-fit" onClick={() => void handleLogout()}>
        로그아웃
      </Button>
    </main>
  )
}

export default HomePage
