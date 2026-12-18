import { useRef, useState } from 'react'
import { logout } from '@/features/auth/api'
import { getApiErrorMessage } from '@/utils/apiError'

// 로그아웃 버튼용: 진행 중 표시, 연타 방지, 실패 문구
// logout()은 푸시 토큰 정리(최대 5초)를 기다린 뒤 요청해서, 그 사이 다시 누르면 요청이 여러 번 나감
// 버튼을 끄는 것(state)은 다음 렌더부터 적용되므로, 같은 순간의 연타는 ref로 막음
export const useLogout = () => {
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lockRef = useRef(false)

  const handleLogout = async () => {
    if (lockRef.current) return
    lockRef.current = true
    setIsLoggingOut(true)
    setError(null)
    try {
      await logout()
    } catch (e) {
      setError(getApiErrorMessage(e))
    } finally {
      // 성공하면 로그인 화면으로 넘어가지만, 실패했을 때 다시 누를 수 있게 잠금을 풂
      lockRef.current = false
      setIsLoggingOut(false)
    }
  }

  return { handleLogout, isLoggingOut, error }
}
