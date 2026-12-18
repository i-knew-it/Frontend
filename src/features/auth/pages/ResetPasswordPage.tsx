import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { resetPassword } from '@/features/auth/api'
import AuthLayout from '@/features/auth/components/AuthLayout'
import FormError from '@/components/common/FormError'
import FormField from '@/features/auth/components/FormField'
import { Button } from '@/components/ui/button'
import { getApiErrorCode, getApiErrorMessage } from '@/utils/apiError'
import { resetPasswordSchema, type ResetPasswordForm } from '@/features/auth/schemas'

const MISSING_TOKEN_MESSAGE = '재설정 링크가 올바르지 않아요. 비밀번호 찾기에서 다시 요청해 주세요.'

// 비밀번호 재설정 (/reset-password?token=...): 메일 링크로 들어와서 새 비밀번호를 정함
const ResetPasswordPage = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  // 주소의 토큰은 한 번 읽어 상태에 두고, 주소창에서는 지움 (주소 기록이나 화면 공유로 새지 않게)
  const [token] = useState(() => searchParams.get('token'))
  // 링크가 만료됐거나 이미 쓴 경우 서버가 알려 주는 문구. 이때는 입력창 대신 다시 요청하도록 안내
  const [linkError, setLinkError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  useEffect(() => {
    if (searchParams.has('token')) navigate('/reset-password', { replace: true })
  }, [searchParams, navigate])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordForm>({ resolver: zodResolver(resetPasswordSchema) })

  const onSubmit = async (values: ResetPasswordForm) => {
    if (!token) return
    setServerError(null)
    try {
      await resetPassword({ token, ...values })
      // 모든 기기가 로그아웃되므로 자동 로그인은 없음. 새 비밀번호로 다시 로그인하게 안내
      navigate('/login?reset=1', { replace: true })
    } catch (error) {
      if (getApiErrorCode(error) === 'INVALID_RESET_TOKEN') {
        setLinkError(getApiErrorMessage(error))
        return
      }
      // 비밀번호 규칙 위반 등은 링크가 그대로 유효하니 서버 문구를 보여 주고 다시 입력하게 함
      setServerError(getApiErrorMessage(error))
    }
  }

  const unusableMessage = !token ? MISSING_TOKEN_MESSAGE : linkError

  return (
    <AuthLayout title="새 비밀번호 설정" description="새로 사용할 비밀번호를 입력해 주세요.">
      {unusableMessage ? (
        <div className="grid gap-5">
          <FormError message={unusableMessage} />
          <Link
            to="/forgot-password"
            className="text-center text-sm font-medium text-foreground underline underline-offset-4"
          >
            비밀번호 찾기로 이동
          </Link>
        </div>
      ) : (
        <form className="grid gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
          <FormError message={serverError} />
          <FormField
            id="newPassword"
            label="새 비밀번호"
            type="password"
            autoComplete="new-password"
            description="8~72자, 영문 대문자·소문자·숫자·특수문자 각 1개 이상"
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
          <FormField
            id="newPasswordConfirm"
            label="새 비밀번호 확인"
            type="password"
            autoComplete="new-password"
            error={errors.newPasswordConfirm?.message}
            {...register('newPasswordConfirm')}
          />
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? '변경 중…' : '비밀번호 변경'}
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}

export default ResetPasswordPage
