import { useEffect, useState, type ReactNode } from 'react'
import { restoreSession, type RestoreResult } from '@/features/auth/api'
import { Button } from '@/components/ui/button'
import { DEFAULT_ERROR_MESSAGE } from '@/utils/apiError'

type Status = 'loading' | 'ready' | 'error'

const toStatus = (result: RestoreResult): Status =>
  result === 'error' ? 'error' : 'ready'

// 로그인 상태 복구가 끝날 때까지 화면을 그리지 않음
// (안 기다리면 토큰이 비어 있는 순간 ProtectedRoute가 /login으로 보내버림)
// 네트워크·서버 오류로 확인하지 못하면 다시 시도 화면을 보여줌
const AuthInitializer = ({ children }: { children: ReactNode }) => {
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    restoreSession().then((result) => setStatus(toStatus(result)))
  }, [])

  const handleRetry = () => {
    setStatus('loading')
    restoreSession().then((result) => setStatus(toStatus(result)))
  }

  if (status === 'loading') return null

  if (status === 'error') {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-muted-foreground">{DEFAULT_ERROR_MESSAGE}</p>
        <Button onClick={handleRetry}>다시 시도</Button>
      </div>
    )
  }

  return children
}

export default AuthInitializer
