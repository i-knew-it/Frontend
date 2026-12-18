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
import { emailCodeSchema, signupSchema, type SignupForm } from '@/features/auth/schemas'
import { useEmailVerification } from '@/features/auth/hooks/useEmailVerification'

// 가입할 수 없는 이메일이라 이메일 입력칸 아래에 보여 줄 에러 (이미 가입됨, 탈퇴 유예 중)
const EMAIL_FIELD_ERROR_CODES = ['EMAIL_ALREADY_EXISTS', 'ACCOUNT_PENDING_DELETION']

const SignUpPage = () => {
  const [serverError, setServerError] = useState<string | null>(null)
  // 이메일 인증번호 입력칸 (가입 폼과 따로 둠: 가입 요청에는 번호가 아니라 인증 토큰이 들어감)
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState<string | null>(null)
  const verification = useEmailVerification()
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

  const emailField = register('email')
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

  // [인증번호 받기] / [다시 받기]. 이메일 형식이 맞을 때만 보냄
  const handleSendCode = async () => {
    if (!(await trigger('email'))) return
    setCode('')
    setCodeError(null)
    try {
      await verification.sendCode(getValues('email').trim())
    } catch (error) {
      // 이미 가입됨·탈퇴 유예 중·너무 자주 요청(429)·형식 오류 모두 이메일 칸 아래에 서버 문구로 보여 줌
      // (기다리는 사이 이메일을 고친 요청의 에러는 훅이 던지지 않으므로 여기에 오지 않음)
      setError('email', { type: 'server', message: getApiErrorMessage(error) })
    }
  }

  // [확인]과 Enter가 같이 쓰는 확인 처리: 번호 형식을 먼저 보고, 맞으면 서버에 확인
  const handleVerifyCode = async () => {
    // 이미 확인 중이면 같은 번호로 또 보내지 않음 (Enter 연타. 같은 렌더 안의 중복은 훅의 잠금이 막음)
    // 번호를 다시 받는 중에도 확인하지 않음 (곧 새 번호가 와서 지금 번호는 무효가 됨)
    if (verification.isVerifying || verification.isSending) return
    const parsed = emailCodeSchema.safeParse(code)
    if (!parsed.success) {
      setCodeError(parsed.error.issues[0].message)
      return
    }
    setCodeError(null)
    try {
      // 이번 요청이 실제로 반영됐을 때만 입력칸을 비움
      // (기다리는 사이 다른 이메일로 바꿔 새 번호를 입력했다면, 늦게 온 이전 결과가 그 번호를 지우면 안 됨)
      if ((await verification.verify(parsed.data)) === 'done') setCode('')
    } catch (error) {
      // 400 EMAIL_CODE_INVALID: 틀림·만료·5번 틀림 (서버 문구가 "다시 받아주세요"까지 안내함)
      setCodeError(getApiErrorMessage(error))
    }
  }

  const onSubmit = async (values: SignupForm) => {
    setServerError(null)
    // 지금 입력칸의 이메일로 인증을 마쳤는지 확인 (인증 뒤 이메일을 바꿨거나 30분이 지났으면 다시 인증)
    const verificationToken = verification.getTokenFor(values.email)
    if (!verificationToken) {
      const expired = verification.phase === 'verified'
      if (expired) verification.reset()
      setError('email', {
        type: 'server',
        message: expired ? '인증 시간이 지났어요. 인증번호를 다시 받아 주세요.' : '이메일 인증을 먼저 해 주세요.',
      })
      return
    }
    try {
      // 가입하면 바로 로그인된 상태. 저장하면 PublicRoute가 /onboarding으로 이동시킴
      saveAuth(await signup({ ...values, verificationToken }))
    } catch (error) {
      // 이메일·닉네임 문제는 해당 입력칸 아래에 보여줌
      // (닉네임은 확인한 뒤 다른 사람이 먼저 쓴 경우에도 여기서 알게 됨)
      const code = getApiErrorCode(error)
      if (code && EMAIL_FIELD_ERROR_CODES.includes(code)) {
        setError('email', { type: 'server', message: getApiErrorMessage(error) })
        return
      }
      // 서버가 인증 토큰을 받아 주지 않음 (만료 등) → 인증을 처음부터 다시
      if (code === 'EMAIL_VERIFICATION_REQUIRED') {
        verification.reset()
        setError('email', { type: 'server', message: getApiErrorMessage(error) })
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
          success={verification.phase === 'verified' ? '인증된 이메일이에요.' : undefined}
          description={verification.phase === 'sent' ? '메일로 인증번호를 보냈어요. 10분 안에 입력해 주세요.' : undefined}
          action={
            verification.phase !== 'verified' && (
              <Button
                type="button"
                variant="outline"
                className="h-9 shrink-0"
                disabled={verification.isSending || verification.cooldownSeconds > 0}
                onClick={() => void handleSendCode()}
              >
                {verification.isSending
                  ? '보내는 중…'
                  : verification.cooldownSeconds > 0
                    ? `다시 받기 (${verification.cooldownSeconds}초)`
                    : verification.phase === 'sent'
                      ? '다시 받기'
                      : '인증번호 받기'}
              </Button>
            )
          }
          {...emailField}
          onChange={(e) => {
            void emailField.onChange(e)
            // 이메일을 고치면 이전 이메일로 진행한 인증은 무효 (다른 주소로 가입되는 일 방지)
            // 보내기 전(idle)이라도 이전 이메일의 429 대기 시간이 남아 있으면 지움 (대기 시간은 이메일마다 따로)
            if (verification.phase !== 'idle' || verification.isSending || verification.cooldownSeconds > 0) {
              verification.reset()
              setCode('')
              setCodeError(null)
            }
            if (errors.email?.type === 'server') clearErrors('email')
          }}
        />
        {verification.phase === 'sent' && (
          <FormField
            id="emailCode"
            label="인증번호"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="6자리 숫자"
            value={code}
            error={codeError ?? undefined}
            onChange={(e) => {
              setCode(e.target.value)
              setCodeError(null)
            }}
            // 번호 칸에서 Enter를 누르면 가입이 아니라 번호 확인
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void handleVerifyCode()
              }
            }}
            action={
              <Button
                type="button"
                variant="outline"
                className="h-9 shrink-0"
                disabled={verification.isVerifying || verification.isSending || code.trim().length === 0}
                onClick={() => void handleVerifyCode()}
              >
                {verification.isVerifying ? '확인 중…' : '확인'}
              </Button>
            }
          />
        )}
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
