import { useEffect, useState, type ReactNode } from 'react'
import { restoreSession } from '@/api/auth'

// 로그인 상태 복구가 끝날 때까지 화면을 그리지 않음
// (안 기다리면 토큰이 비어 있는 순간 ProtectedRoute가 /login으로 보내버림)
const AuthInitializer = ({ children }: { children: ReactNode }) => {
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    restoreSession().finally(() => setIsReady(true))
  }, [])

  if (!isReady) return null

  return children
}

export default AuthInitializer
