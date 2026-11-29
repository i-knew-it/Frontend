import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import { saveAuth, signup } from '@/api/auth'
import AuthLayout from '@/components/auth/AuthLayout'
import FormError from '@/components/auth/FormError'
import FormField from '@/components/auth/FormField'
import SocialLoginButtons from '@/components/auth/SocialLoginButtons'
import { Button } from '@/components/ui/button'
import { getApiErrorCode, getApiErrorMessage } from '@/utils/apiError'
import { signupSchema, type SignupForm } from './schemas'

const SignUpPage = () => {
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupForm>({ resolver: zodResolver(signupSchema) })

  const onSubmit = async (values: SignupForm) => {
    setServerError(null)
    try {
      // 가입하면 바로 로그인된 상태. 저장하면 PublicRoute가 /onboarding으로 이동시킴
      await saveAuth(await signup(values))
    } catch (error) {
      // 이메일 중복은 이메일 입력칸 아래에 보여줌
      if (getApiErrorCode(error) === 'EMAIL_ALREADY_EXISTS') {
        setError('email', { message: getApiErrorMessage(error) })
        return
      }
      setServerError(getApiErrorMessage(error))
    }
  }

  return (
    <AuthLayout title="회원가입" description="하루 한 질문으로 내 말로 설명하는 연습을 시작해요.">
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
        <FormField
          id="nickname"
          label="닉네임"
          autoComplete="nickname"
          description="2~20자, 한글·영문·숫자·_"
          error={errors.nickname?.message}
          {...register('nickname')}
        />
        <FormField
          id="password"
          label="비밀번호"
          type="password"
          autoComplete="new-password"
          description="8~72자, 영문 대문자·소문자·숫자·특수문자 각 1개 이상"
          error={errors.password?.message}
          {...register('password')}
        />
        <FormField
          id="passwordConfirm"
          label="비밀번호 확인"
          type="password"
          autoComplete="new-password"
          error={errors.passwordConfirm?.message}
          {...register('passwordConfirm')}
        />
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? '가입 중…' : '가입하기'}
        </Button>
      </form>

      <div className="mt-6">
        <SocialLoginButtons />
      </div>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        이미 계정이 있나요?{' '}
        <Link to="/login" className="font-medium text-foreground underline underline-offset-4">
          로그인
        </Link>
      </p>
    </AuthLayout>
  )
}

export default SignUpPage
