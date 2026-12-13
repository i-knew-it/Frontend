import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useSearchParams } from 'react-router-dom'
import { login, saveAuth } from '@/features/auth/api'
import { clearAccountDeletedNotice, hasAccountDeletedNotice } from '@/features/auth/accountDeletedNotice'
import AuthLayout from '@/features/auth/components/AuthLayout'
import FormError from '@/components/common/FormError'
import FormField from '@/features/auth/components/FormField'
import SocialLoginButtons from '@/features/auth/components/SocialLoginButtons'
import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/utils/apiError'
import { loginSchema, type LoginForm } from '@/features/auth/schemas'

// 소셜 로그인 실패 시 백엔드가 /login?error=코드 로 보냄 (안내 문구는 프론트에서 작성)
const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  EMAIL_ALREADY_EXISTS: '같은 이메일로 가입한 계정이 있어요. 이메일로 로그인해 주세요.',
  EMAIL_NOT_VERIFIED: '이메일 인증이 완료되지 않은 계정이에요. 다른 계정으로 시도해 주세요.',
  OAUTH_FAILED: '소셜 로그인에 실패했어요. 다시 시도해 주세요.',
}

const LoginPage = () => {
  const [searchParams] = useSearchParams()
  const oauthErrorCode = searchParams.get('error')
  // 주소창 값이라 아무 문자열이나 올 수 있음. __proto__ 같은 값이 객체 기본 속성을 꺼내지 않도록
  // 직접 정의한 코드일 때만 그 문구를 쓰고, 나머지는 기본 문구
  const oauthError = oauthErrorCode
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

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (values: LoginForm) => {
    setServerError(null)
    try {
      // 저장만 하면 PublicRoute가 /home 또는 /onboarding으로 이동시킴
      saveAuth(await login(values))
    } catch (error) {
      // 비밀번호 틀림, 5회 실패 차단(429) 등은 서버 문구를 그대로 보여줌
      setServerError(getApiErrorMessage(error))
    }
  }

  return (
    <AuthLayout title="로그인" description="오늘의 질문이 기다리고 있어요.">
      <form className="grid gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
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
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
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
