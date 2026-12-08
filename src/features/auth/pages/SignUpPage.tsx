import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import { checkNickname, saveAuth, signup } from '@/features/auth/api'
import AuthLayout from '@/features/auth/components/AuthLayout'
import FormError from '@/components/common/FormError'
import FormField from '@/features/auth/components/FormField'
import SocialLoginButtons from '@/features/auth/components/SocialLoginButtons'
import { Button } from '@/components/ui/button'
import { getApiErrorCode, getApiErrorMessage } from '@/utils/apiError'
import { signupSchema, type SignupForm } from '@/features/auth/schemas'

const SignUpPage = () => {
  const [serverError, setServerError] = useState<string | null>(null)
  // 사용 가능하다고 확인된 닉네임 (입력이 바뀌면 더 이상 맞지 않으므로 닉네임과 함께 보관)
  const [availableNickname, setAvailableNickname] = useState<string | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  // 확인 요청이 겹쳤을 때 가장 마지막 요청의 결과만 쓰기 위한 번호
  const checkSeq = useRef(0)

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    getValues,
    trigger,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SignupForm>({ resolver: zodResolver(signupSchema) })

  const nicknameField = register('nickname')
  const nicknameValue = (useWatch({ control, name: 'nickname' }) ?? '').trim()

  // 닉네임 중복 확인. 형식이 맞을 때만 서버에 물어봄
  const handleCheckNickname = async () => {
    if (!(await trigger('nickname'))) return
    const nickname = getValues('nickname').trim()
    const seq = ++checkSeq.current
    setIsChecking(true)
    setAvailableNickname(null)
    try {
      const available = await checkNickname(nickname)
      // 확인하는 동안 닉네임을 고쳤거나 다시 확인을 눌렀다면 이 결과는 버림
      if (seq !== checkSeq.current || getValues('nickname').trim() !== nickname) return
      if (available) setAvailableNickname(nickname)
      else setError('nickname', { type: 'server', message: '이미 사용 중인 닉네임이에요.' })
    } catch (error) {
      if (seq === checkSeq.current) setError('nickname', { type: 'server', message: getApiErrorMessage(error) })
    } finally {
      if (seq === checkSeq.current) setIsChecking(false)
    }
  }

  const onSubmit = async (values: SignupForm) => {
    setServerError(null)
    try {
      // 가입하면 바로 로그인된 상태. 저장하면 PublicRoute가 /onboarding으로 이동시킴
      saveAuth(await signup(values))
    } catch (error) {
      // 이메일·닉네임 중복은 해당 입력칸 아래에 보여줌
      // (닉네임은 확인한 뒤 다른 사람이 먼저 쓴 경우에도 여기서 알게 됨)
      const code = getApiErrorCode(error)
      if (code === 'EMAIL_ALREADY_EXISTS') {
        setError('email', { message: getApiErrorMessage(error) })
        return
      }
      if (code === 'NICKNAME_ALREADY_EXISTS') {
        setAvailableNickname(null)
        setError('nickname', { type: 'server', message: getApiErrorMessage(error) })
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
          success={availableNickname !== null && availableNickname === nicknameValue ? '사용할 수 있는 닉네임이에요.' : undefined}
          action={
            <Button type="button" variant="outline" className="h-9 shrink-0" disabled={isChecking || nicknameValue.length === 0} onClick={() => void handleCheckNickname()}>
              {isChecking ? '확인 중…' : '중복 확인'}
            </Button>
          }
          {...nicknameField}
          onChange={(e) => {
            void nicknameField.onChange(e)
            // 닉네임을 고치면 진행 중이던 확인과 이전 성공 결과를 모두 무효로 함
            // (A를 확인하는 중 B로 바꿨다가 A로 되돌려도 이전 결과가 다시 살아나지 않게 요청 번호를 올림)
            checkSeq.current += 1
            setAvailableNickname(null)
            setIsChecking(false)
            // 서버가 알려 준 이전 결과(중복 등)는 지움
            if (errors.nickname?.type === 'server') clearErrors('nickname')
          }}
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
