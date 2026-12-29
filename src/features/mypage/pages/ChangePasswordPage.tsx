import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import FormError from '@/components/common/FormError'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/features/auth/authStore'
import FormField from '@/features/auth/components/FormField'
import { useMe } from '@/features/auth/hooks/useMe'
import { changePasswordSchema, type ChangePasswordForm } from '@/features/auth/schemas'
import { changePassword } from '@/features/mypage/api'
import { getApiErrorCode, getApiErrorMessage } from '@/utils/apiError'

// 비밀번호 변경 (/mypage/password): 지금 비밀번호를 확인하고 새 비밀번호로 바꿈
const ChangePasswordPage = () => {
  const { data: me } = useMe()
  const [serverError, setServerError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  // 버튼은 요청 중에 꺼지지만, 같은 렌더 안의 Enter 연타는 상태로 막지 못해서 ref로 잠금
  const submittingRef = useRef(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordForm>({ resolver: zodResolver(changePasswordSchema) })

  const onSubmit = async (values: ChangePasswordForm) => {
    if (submittingRef.current) return
    submittingRef.current = true
    setServerError(null)
    // 요청한 계정을 기억해 둠 (응답을 기다리는 사이 계정이 바뀌면 새 토큰을 넣지 않음)
    const userId = useAuthStore.getState().user?.id
    try {
      const accessToken = await changePassword(values)
      // 다른 기기는 로그아웃되고, 이 기기는 새 토큰으로 계속 로그인 상태를 유지함
      // (Refresh 쿠키는 서버가 응답에서 새로 심음)
      const { user, setAccessToken } = useAuthStore.getState()
      if (user?.id === userId) setAccessToken(accessToken)
      setDone(true)
    } catch (error) {
      // 지금 비밀번호가 틀림 → 그 칸 아래에 (401이 아니라 400이라 로그아웃되지 않음)
      if (getApiErrorCode(error) === 'INVALID_PASSWORD') {
        setError('currentPassword', { message: getApiErrorMessage(error) })
      } else {
        // 5번 틀려서 잠김(429), 규칙 위반 등은 서버 문구 그대로
        setServerError(getApiErrorMessage(error))
      }
    } finally {
      submittingRef.current = false
    }
  }

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/mypage" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 마이페이지
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">비밀번호 변경</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          바꾸면 이 기기를 뺀 다른 기기에서는 모두 로그아웃돼요.
        </p>
      </header>

      {done ? (
        <div className="grid gap-4">
          <p className="text-sm" role="status">
            비밀번호를 바꿨어요. 다른 기기에서는 새 비밀번호로 다시 로그인해 주세요.
          </p>
          <Link to="/mypage" className="w-fit text-sm font-medium underline underline-offset-4">
            마이페이지로 돌아가기
          </Link>
        </div>
      ) : me?.provider && me.provider !== 'EMAIL' ? (
        // 구글·카카오로 가입한 계정은 비밀번호가 없음
        <p className="text-sm text-muted-foreground">소셜 로그인으로 가입한 계정은 비밀번호가 없어요.</p>
      ) : (
        <form className="grid gap-5" onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate>
          <FormError message={serverError} />
          <FormField
            id="currentPassword"
            label="지금 비밀번호"
            type="password"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />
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
    </main>
  )
}

export default ChangePasswordPage
