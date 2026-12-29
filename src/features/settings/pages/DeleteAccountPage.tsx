import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import FormError from '@/components/common/FormError'
import { Button } from '@/components/ui/button'
import FormField from '@/features/auth/components/FormField'
import { markAccountDeleted } from '@/features/auth/accountDeletedNotice'
import { useAuthStore } from '@/features/auth/authStore'
import { useMe } from '@/features/auth/hooks/useMe'
import { emailCodeSchema } from '@/features/auth/schemas'
import { deleteAccount, sendDeletionCode } from '@/features/settings/api'
import { getApiErrorCode, getApiErrorMessage, getRetryAfterSeconds } from '@/utils/apiError'

const RESEND_INTERVAL_SECONDS = 60

// 본인 확인 방법: 비밀번호로 가입한 계정은 비밀번호, 구글처럼 비밀번호가 없는 계정은 메일 인증번호
type Method = 'password' | 'code'

// 회원 탈퇴 (/settings/delete-account)
const DeleteAccountPage = () => {
  const { data: me, isPending, isError, error, refetch } = useMe()

  // 서버가 "이 계정은 다른 방법으로 확인해야 한다"고 알려 주면 바꿔 씀 (가입 방식만으로 정해지지 않는 경우 대비)
  const [methodOverride, setMethodOverride] = useState<Method | null>(null)
  const method: Method = methodOverride ?? (me?.provider === 'EMAIL' ? 'password' : 'code')

  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  // 인증번호 발송 상태
  const [codeSent, setCodeSent] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [cooldownUntil, setCooldownUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const cooldownSeconds = Math.max(0, Math.ceil((cooldownUntil - now) / 1000))

  const [isDeleting, setIsDeleting] = useState(false)
  // 같은 렌더 안에서 탈퇴 요청이 두 번 나가지 않게 (Enter 연타 등. state는 다음 렌더에 바뀌므로 ref로 막음)
  const deletingRef = useRef(false)

  // 대기 시간이 남아 있을 때만 1초마다 다시 그림
  useEffect(() => {
    if (cooldownUntil <= Date.now()) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [cooldownUntil])

  const startCooldown = (seconds: number) => {
    const start = Date.now()
    setNow(start)
    setCooldownUntil(start + seconds * 1000)
  }

  const switchMethod = (next: Method, notice: string) => {
    setMethodOverride(next)
    setFieldError(null)
    setMessage(notice)
  }

  const handleSendCode = async () => {
    if (isSending || cooldownSeconds > 0) return
    setMessage(null)
    setFieldError(null)
    setIsSending(true)
    try {
      await sendDeletionCode()
      setCodeSent(true)
      startCooldown(RESEND_INTERVAL_SECONDS)
    } catch (e) {
      // 비밀번호가 있는 계정이면 서버가 400으로 거절함 → 비밀번호로 확인
      if (getApiErrorCode(e) === 'VALIDATION_ERROR') {
        switchMethod('password', '이 계정은 비밀번호로 확인해요. 비밀번호를 입력해 주세요.')
        return
      }
      const retryAfter = getRetryAfterSeconds(e)
      if (retryAfter !== undefined) startCooldown(retryAfter)
      setMessage(getApiErrorMessage(e))
    } finally {
      setIsSending(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (deletingRef.current) return
    setMessage(null)
    setFieldError(null)

    if (method === 'password' && password.length === 0) {
      setFieldError('비밀번호를 입력해 주세요.')
      return
    }
    if (method === 'code') {
      const parsed = emailCodeSchema.safeParse(code)
      if (!parsed.success) {
        setFieldError(parsed.error.issues[0]?.message ?? '인증번호를 확인해 주세요.')
        return
      }
    }
    if (!confirmed) {
      setMessage('안내 내용을 확인했다면 체크해 주세요.')
      return
    }

    const startUserId = useAuthStore.getState().user?.id
    deletingRef.current = true
    setIsDeleting(true)
    try {
      await deleteAccount(method === 'password' ? { password } : { code: code.trim() })
    } catch (err) {
      deletingRef.current = false
      setIsDeleting(false)
      const errorCode = getApiErrorCode(err)
      if (errorCode === 'INVALID_PASSWORD' || errorCode === 'EMAIL_CODE_INVALID') {
        setFieldError(getApiErrorMessage(err))
        return
      }
      // 계정에 맞는 확인 값이 아님 → 다른 방법으로 바꿔서 다시 받음
      if (errorCode === 'VALIDATION_ERROR') {
        if (method === 'password') switchMethod('code', '이 계정은 메일 인증번호로 확인해요. 인증번호를 받아 주세요.')
        else switchMethod('password', '이 계정은 비밀번호로 확인해요. 비밀번호를 입력해 주세요.')
        return
      }
      setMessage(getApiErrorMessage(err))
      return
    }

    // 서버가 이 계정의 모든 기기 로그인과 푸시 토큰을 지웠으므로 이 기기에서 따로 지울 것은 없음
    // (저장해 둔 기기 토큰은 지우지 않음: 응답이 늦게 오는 사이 다른 계정이 같은 기기에 토큰을 등록했을 수 있음.
    //  남아 있어도 다음 로그아웃 때 이미 없는 토큰의 삭제 요청이 한 번 갈 뿐이라 해가 없음)
    // 요청하는 사이 다른 계정으로 바뀌었다면 그 계정은 건드리지 않음
    // 로그인 상태를 비우면 보호 라우트가 로그인 화면으로 보내고, 로그인 화면이 남겨 둔 표시를 보고 안내함
    const { user, clearAuth } = useAuthStore.getState()
    if (user?.id === startUserId) {
      markAccountDeleted()
      clearAuth()
    }
  }

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/settings" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 설정
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">회원 탈퇴</h1>
      </header>

      <section className="grid gap-2 rounded-3xl bg-muted px-5 py-4 text-sm">
        <p className="font-medium">탈퇴하기 전에 확인해 주세요</p>
        <ul className="grid list-disc gap-1 pl-5 text-muted-foreground">
          <li>탈퇴하면 바로 모든 기기에서 로그아웃되고, 알림도 오지 않아요.</li>
          <li>30일 동안은 같은 계정으로 로그인해서 되살릴 수 있어요.</li>
          <li>30일이 지나면 답변, 학습 노트, 학습 기록이 모두 지워지고 되살릴 수 없어요.</li>
        </ul>
      </section>

      {isPending && <div className="h-24 w-full animate-pulse rounded-3xl bg-muted" aria-label="불러오는 중" />}

      {isError && <ErrorRetry error={error} onRetry={() => void refetch()} />}

      {me && (
        <form className="grid gap-5" onSubmit={(e) => void handleSubmit(e)} noValidate>
          <FormError message={message} />

          {method === 'password' ? (
            <FormField
              id="password"
              label="비밀번호"
              type="password"
              autoComplete="current-password"
              description="본인 확인을 위해 비밀번호를 입력해 주세요."
              value={password}
              disabled={isDeleting}
              error={fieldError ?? undefined}
              onChange={(e) => {
                setFieldError(null)
                setPassword(e.target.value)
              }}
            />
          ) : (
            <FormField
              id="code"
              label="인증번호"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="6자리 숫자"
              description={
                codeSent ? `${me.email}로 인증번호를 보냈어요. 10분 안에 입력해 주세요.` : `${me.email}로 인증번호를 보내 본인을 확인해요.`
              }
              value={code}
              disabled={isDeleting}
              error={fieldError ?? undefined}
              onChange={(e) => {
                setFieldError(null)
                setCode(e.target.value)
              }}
              action={
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 shrink-0"
                  disabled={isSending || isDeleting || cooldownSeconds > 0}
                  onClick={() => void handleSendCode()}
                >
                  {isSending
                    ? '보내는 중…'
                    : cooldownSeconds > 0
                      ? `다시 받기 (${cooldownSeconds}초)`
                      : codeSent
                        ? '다시 받기'
                        : '인증번호 받기'}
                </Button>
              }
            />
          )}

          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-destructive"
              checked={confirmed}
              disabled={isDeleting}
              onChange={(e) => {
                setMessage(null)
                setConfirmed(e.target.checked)
              }}
            />
            <span>위 내용을 확인했고, 탈퇴할게요.</span>
          </label>

          <Button type="submit" variant="destructive" size="lg" disabled={isDeleting}>
            {isDeleting ? '탈퇴하는 중…' : '탈퇴하기'}
          </Button>
        </form>
      )}
    </main>
  )
}

export default DeleteAccountPage
