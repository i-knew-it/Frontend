import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useSearchParams } from 'react-router-dom'
import { login, restoreAccount, saveAuth } from '@/features/auth/api'
import { clearAccountDeletedNotice, hasAccountDeletedNotice } from '@/features/auth/accountDeletedNotice'
import AuthLayout from '@/features/auth/components/AuthLayout'
import FormError from '@/components/common/FormError'
import FormField from '@/features/auth/components/FormField'
import SocialLoginButtons from '@/features/auth/components/SocialLoginButtons'
import { Button } from '@/components/ui/button'
import { getApiErrorCode, getApiErrorMessage } from '@/utils/apiError'
import { loginSchema, type LoginForm } from '@/features/auth/schemas'

// 소셜 로그인 실패 시 백엔드가 /login?error=코드 로 보냄 (안내 문구는 프론트에서 작성)
const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  EMAIL_ALREADY_EXISTS: '같은 이메일로 가입한 계정이 있어요. 이메일로 로그인해 주세요.',
  EMAIL_NOT_VERIFIED: '이메일 인증이 완료되지 않은 계정이에요. 다른 계정으로 시도해 주세요.',
  OAUTH_FAILED: '소셜 로그인에 실패했어요. 다시 시도해 주세요.',
}

// 소셜 로그인이 탈퇴 유예 중인 계정이라 막힌 경우 (/login?error=ACCOUNT_PENDING_DELETION&restoreUntil=UTC 시각)
const PENDING_DELETION = 'ACCOUNT_PENDING_DELETION'

// "1월 12일 오후 9:55"처럼 이 기기 시간대로 보여 줌. 주소창 값이라 날짜가 아니면 null
const formatRestoreUntil = (value: string | null): string | null => {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

// 비밀번호 로그인이 탈퇴 유예 중인 계정이라 막혔을 때, 같은 이메일·비밀번호로 바로 되살리기 위해 기억해 둠
interface PendingRestore {
  email: string
  password: string
  // 서버 문구 (복구 기한이 들어 있음)
  message: string
}

const LoginPage = () => {
  const [searchParams] = useSearchParams()
  const oauthErrorCode = searchParams.get('error')
  // 주소창 값이라 아무 문자열이나 올 수 있음. __proto__ 같은 값이 객체 기본 속성을 꺼내지 않도록
  // 직접 정의한 코드일 때만 그 문구를 쓰고, 나머지는 기본 문구
  const isOauthPendingDeletion = oauthErrorCode === PENDING_DELETION
  const oauthRestoreUntil = isOauthPendingDeletion ? formatRestoreUntil(searchParams.get('restoreUntil')) : null
  const oauthError = oauthErrorCode && !isOauthPendingDeletion
    ? Object.hasOwn(OAUTH_ERROR_MESSAGES, oauthErrorCode)
      ? OAUTH_ERROR_MESSAGES[oauthErrorCode]
      : OAUTH_ERROR_MESSAGES.OAUTH_FAILED
    : null

  // 비밀번호 재설정을 마치고 돌아온 경우 (/login?reset=1)
  const justReset = searchParams.get('reset') === '1'
  // 회원 탈퇴를 마치고 온 경우: 한 번만 보여 주고 표시는 지움 (새로고침하면 사라짐)
  const [justDeleted] = useState(hasAccountDeletedNotice)
  useEffect(() => clearAccountDeletedNotice(), [])

  const [serverError, setServerError] = useState<string | null>(null)
  const [pendingRestore, setPendingRestore] = useState<PendingRestore | null>(null)
  const [isRestoring, setIsRestoring] = useState(false)
  // 로그인과 되살리기가 함께 쓰는 잠금: 둘 중 하나만, 한 번만 진행
  // (겹치면 늦게 온 되살리기 응답이 방금 로그인한 다른 계정을 덮어쓸 수 있음. state는 다음 렌더에 바뀌므로 ref로 막음)
  // 성공하면 화면이 바뀌므로 풀지 않고, 실패했을 때만 풀어서 다시 시도할 수 있게 함
  const busyRef = useRef(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (values: LoginForm) => {
    if (busyRef.current) return
    busyRef.current = true
    setServerError(null)
    setPendingRestore(null)
    try {
      // 저장만 하면 PublicRoute가 /home 또는 /onboarding으로 이동시킴
      saveAuth(await login(values))
    } catch (error) {
      busyRef.current = false
      // 탈퇴 유예 중인 계정: 되살리기를 안내 (서버는 비밀번호가 맞을 때만 이 응답을 줌)
      if (getApiErrorCode(error) === PENDING_DELETION) {
        setPendingRestore({ email: values.email, password: values.password, message: getApiErrorMessage(error) })
        return
      }
      // 비밀번호 틀림, 5회 실패 차단(429) 등은 서버 문구를 그대로 보여줌
      setServerError(getApiErrorMessage(error))
    }
  }

  const handleRestore = async () => {
    if (!pendingRestore || busyRef.current) return
    setServerError(null)
    busyRef.current = true
    setIsRestoring(true)
    try {
      // 되살리면 바로 로그인됨 (저장하면 PublicRoute가 이동시킴)
      saveAuth(await restoreAccount({ email: pendingRestore.email, password: pendingRestore.password }))
    } catch (error) {
      setServerError(getApiErrorMessage(error))
      busyRef.current = false
      setIsRestoring(false)
    }
  }

  return (
    <AuthLayout title="로그인" description="오늘의 질문이 기다리고 있어요.">
      {/* 제출할 때 handleSubmit을 부름 (렌더 중에 onSubmit을 감싸 넘기면, 잠금 ref를 렌더 중에 읽는 것으로 보는 린트 규칙에 걸림) */}
      <form className="grid gap-5" onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate>
        {justReset && (
          <p role="status" className="rounded-2xl bg-muted px-4 py-3 text-sm">
            비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요.
          </p>
        )}
        {justDeleted && (
          <p role="status" className="rounded-2xl bg-muted px-4 py-3 text-sm">
            탈퇴했어요. 30일 안에 같은 계정으로 로그인하면 되살릴 수 있어요.
          </p>
        )}
        {isOauthPendingDeletion && (
          <div role="status" className="grid gap-2 rounded-2xl bg-muted px-4 py-3 text-sm">
            <p>
              탈퇴 처리 중인 계정이에요.{' '}
              {oauthRestoreUntil ? `${oauthRestoreUntil}까지 되살릴 수 있어요.` : '30일 안에 되살릴 수 있어요.'}
            </p>
            <Link to="/restore-account" className="w-fit font-medium underline underline-offset-4">
              메일 인증번호로 계정 되살리기
            </Link>
          </div>
        )}
        {pendingRestore && (
          <div role="status" className="grid gap-3 rounded-2xl bg-muted px-4 py-3 text-sm">
            <p>{pendingRestore.message}</p>
            <Button type="button" className="w-full" disabled={isRestoring || isSubmitting} onClick={() => void handleRestore()}>
              {isRestoring ? '되살리는 중…' : '계정 되살리기'}
            </Button>
          </div>
        )}
        <FormError message={serverError ?? oauthError} />
        <FormField
          id="email"
          label="이메일"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <FormField
          id="password"
          label="비밀번호"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="-mt-2 text-right">
          <Link to="/forgot-password" className="text-sm text-muted-foreground underline underline-offset-4">
            비밀번호를 잊으셨나요?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || isRestoring}>
          {isSubmitting ? '로그인 중…' : '로그인'}
        </Button>
      </form>

      <div className="mt-6">
        <SocialLoginButtons />
      </div>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        아직 계정이 없나요?{' '}
        <Link to="/signup" className="font-medium text-foreground underline underline-offset-4">
          회원가입
        </Link>
      </p>
    </AuthLayout>
  )
}

export default LoginPage
