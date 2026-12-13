import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import FormError from '@/components/common/FormError'
import { Button } from '@/components/ui/button'
import { restoreAccount, saveAuth, sendRestoreCode } from '@/features/auth/api'
import AuthLayout from '@/features/auth/components/AuthLayout'
import FormField from '@/features/auth/components/FormField'
import { emailCodeSchema } from '@/features/auth/schemas'
import { getApiErrorCode, getApiErrorMessage, getRetryAfterSeconds } from '@/utils/apiError'
import { z } from 'zod'

const RESEND_INTERVAL_SECONDS = 60
const emailSchema = z.string().trim().email('올바른 이메일 형식이 아니에요.')

// 탈퇴 처리 중인 구글 계정 되살리기 (/restore-account)
// 비밀번호가 없는 계정이라 메일로 받은 인증번호로 본인을 확인함 (비밀번호 계정은 로그인 화면에서 바로 되살림)
const RestoreAccountPage = () => {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  // 인증번호를 보낸 이메일 (이메일을 고치면 다시 받아야 함)
  const [sentEmail, setSentEmail] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [codeError, setCodeError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const [isSending, setIsSending] = useState(false)
  const [cooldownUntil, setCooldownUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const cooldownSeconds = Math.max(0, Math.ceil((cooldownUntil - now) / 1000))

  const [isRestoring, setIsRestoring] = useState(false)
  // 같은 렌더 안에서 복구 요청이 두 번 나가지 않게 (Enter 연타 등)
  const restoringRef = useRef(false)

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

  const handleSendCode = async () => {
    if (isSending || cooldownSeconds > 0) return
    setMessage(null)
    setCodeError(null)
    const parsed = emailSchema.safeParse(email)
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0]?.message ?? '이메일을 확인해 주세요.')
      return
    }
    setEmailError(null)
    setIsSending(true)
    try {
      // 서버는 가입·탈퇴 여부를 알려 주지 않으려고 항상 204를 줌 (실제로는 되살릴 수 있는 계정일 때만 보냄)
      await sendRestoreCode(parsed.data)
      setSentEmail(parsed.data)
      startCooldown(RESEND_INTERVAL_SECONDS)
    } catch (e) {
      const retryAfter = getRetryAfterSeconds(e)
      if (retryAfter !== undefined) startCooldown(retryAfter)
      setMessage(getApiErrorMessage(e))
    } finally {
      setIsSending(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (restoringRef.current) return
    setMessage(null)
    if (!sentEmail) {
      setEmailError('먼저 인증번호를 받아 주세요.')
      return
    }
    const parsed = emailCodeSchema.safeParse(code)
    if (!parsed.success) {
      setCodeError(parsed.error.issues[0]?.message ?? '인증번호를 확인해 주세요.')
      return
    }
    setCodeError(null)
    restoringRef.current = true
    setIsRestoring(true)
    try {
      // 되살리면 바로 로그인됨 (저장하면 PublicRoute가 홈으로 이동시킴)
      saveAuth(await restoreAccount({ email: sentEmail, code: parsed.data }))
    } catch (err) {
      restoringRef.current = false
      setIsRestoring(false)
      if (getApiErrorCode(err) === 'EMAIL_CODE_INVALID') {
        setCodeError(getApiErrorMessage(err))
        return
      }
      setMessage(getApiErrorMessage(err))
    }
  }

  return (
    <AuthLayout title="계정 되살리기" description="탈퇴하고 30일이 지나지 않은 계정을 되살릴 수 있어요.">
      <form className="grid gap-5" onSubmit={(e) => void handleSubmit(e)} noValidate>
        <FormError message={message} />
        <FormField
          id="email"
          label="이메일"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          // 보내는 동안은 고칠 수 없게 함 (응답이 오면 보낸 이메일을 기억하는데, 그사이 고치면 화면과 요청 이메일이 달라짐)
          disabled={isRestoring || isSending}
          error={emailError ?? undefined}
          onChange={(e) => {
            setEmail(e.target.value)
            setEmailError(null)
            // 다른 이메일로 바꾸면 보낸 인증번호는 쓸 수 없음
            if (sentEmail !== null) {
              setSentEmail(null)
              setCooldownUntil(0)
            }
          }}
          action={
            <Button
              type="button"
              variant="outline"
              className="h-9 shrink-0"
              disabled={isSending || isRestoring || cooldownSeconds > 0}
              onClick={() => void handleSendCode()}
            >
              {isSending
                ? '보내는 중…'
                : cooldownSeconds > 0
                  ? `다시 받기 (${cooldownSeconds}초)`
                  : sentEmail
                    ? '다시 받기'
                    : '인증번호 받기'}
            </Button>
          }
        />
        {sentEmail && (
          <FormField
            id="code"
            label="인증번호"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="6자리 숫자"
            description="되살릴 수 있는 계정이면 메일로 인증번호를 보냈어요. 10분 안에 입력해 주세요."
            value={code}
            disabled={isRestoring}
            error={codeError ?? undefined}
            onChange={(e) => {
              setCode(e.target.value)
              setCodeError(null)
            }}
          />
        )}
        <Button type="submit" size="lg" className="w-full" disabled={isRestoring || !sentEmail}>
          {isRestoring ? '되살리는 중…' : '계정 되살리기'}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        이메일과 비밀번호로 가입했다면{' '}
        <Link to="/login" className="font-medium text-foreground underline underline-offset-4">
          로그인
        </Link>
        에서 바로 되살릴 수 있어요.
      </p>
    </AuthLayout>
  )
}

export default RestoreAccountPage
