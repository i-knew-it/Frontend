import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import { requestPasswordReset } from '@/features/auth/api'
import AuthLayout from '@/features/auth/components/AuthLayout'
import FormError from '@/components/common/FormError'
import FormField from '@/features/auth/components/FormField'
import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/utils/apiError'
import { forgotPasswordSchema, type ForgotPasswordForm } from '@/features/auth/schemas'

// 비밀번호 찾기 (/forgot-password): 이메일로 재설정 링크를 받음
const ForgotPasswordPage = () => {
  const [serverError, setServerError] = useState<string | null>(null)
  // 메일을 요청했다면 그 이메일. 서버는 가입 여부와 상관없이 성공으로 답하므로 "보냈다"고 단정하지 않음
  const [requestedEmail, setRequestedEmail] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordForm>({ resolver: zodResolver(forgotPasswordSchema) })

  const onSubmit = async (values: ForgotPasswordForm) => {
    setServerError(null)
    try {
      await requestPasswordReset(values.email)
      setRequestedEmail(values.email)
    } catch (error) {
      // 이메일 형식 오류, 1시간 3회 초과(429) 등은 서버 문구를 그대로 보여줌
      setServerError(getApiErrorMessage(error))
    }
  }

  return (
    <AuthLayout title="비밀번호 찾기" description="가입한 이메일로 비밀번호를 다시 설정하는 링크를 보내 드려요.">
      {requestedEmail ? (
        <div className="grid gap-5">
          <div role="status" className="grid gap-2 rounded-2xl bg-muted px-4 py-4 text-sm">
            <p className="font-medium">가입된 이메일이라면 안내 메일을 보냈어요.</p>
            <p className="text-muted-foreground">
              {requestedEmail}의 메일함을 확인해 주세요. 링크는 30분 동안, 한 번만 쓸 수 있어요.
            </p>
            <p className="text-muted-foreground">Google로 가입했다면 메일이 가지 않아요. Google로 로그인해 주세요.</p>
          </div>
          <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => setRequestedEmail(null)}>
            다른 이메일로 다시 요청
          </Button>
        </div>
      ) : (
        <form className="grid gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
          <FormError message={serverError} />
          <FormField
            id="email"
            label="이메일"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? '요청 중…' : '재설정 링크 받기'}
          </Button>
        </form>
      )}

      <p className="mt-8 text-center text-sm text-muted-foreground">
        <Link to="/login" className="font-medium text-foreground underline underline-offset-4">
          로그인으로 돌아가기
        </Link>
      </p>
    </AuthLayout>
  )
}

export default ForgotPasswordPage
