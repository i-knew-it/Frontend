import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import FormField from '@/features/auth/components/FormField'
import { Button } from '@/components/ui/button'
import { nicknameSchema, type NicknameForm } from '@/features/auth/schemas'
import type { User } from '@/features/auth/types'
import { useUpdateNickname } from '@/features/mypage/hooks/useMyPage'
import { getApiErrorMessage } from '@/utils/apiError'

const PROVIDER_LABELS = {
  EMAIL: '이메일로 가입',
  GOOGLE: '구글로 가입',
  KAKAO: '카카오로 가입',
} as const

interface ProfileSectionProps {
  me: User
}

// 프로필: 사진(없으면 닉네임 첫 글자), 닉네임(바로 수정), 이메일과 가입 방식
const ProfileSection = ({ me }: ProfileSectionProps) => {
  const [editing, setEditing] = useState(false)
  // 사진 주소는 1시간 뒤 만료됨 → 못 불러온 주소는 기억해 두고 첫 글자를 보여 줌
  const [brokenImageUrl, setBrokenImageUrl] = useState<string | null>(null)
  const showImage = !!me.profileImageUrl && me.profileImageUrl !== brokenImageUrl

  const updateNickname = useUpdateNickname()
  // 저장 버튼은 요청 중에 꺼지지만, 같은 렌더 안의 Enter 연타는 상태로 막지 못해서 ref로 잠금
  const savingRef = useRef(false)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors },
  } = useForm<NicknameForm>({ resolver: zodResolver(nicknameSchema), defaultValues: { nickname: me.nickname } })

  const startEditing = () => {
    reset({ nickname: me.nickname })
    setEditing(true)
  }

  const onSubmit = async ({ nickname }: NicknameForm) => {
    if (savingRef.current) return
    // 그대로면 요청하지 않고 닫음
    if (nickname === me.nickname) {
      setEditing(false)
      return
    }
    savingRef.current = true
    try {
      await updateNickname.mutateAsync(nickname)
      setEditing(false)
    } catch (error) {
      // 409 이미 쓰는 닉네임, 400 형식 오류 → 서버 문구를 입력칸 아래에
      setError('nickname', { message: getApiErrorMessage(error) })
    } finally {
      savingRef.current = false
    }
  }

  const unchanged = useWatch({ control, name: 'nickname' })?.trim() === me.nickname

  return (
    <section className="flex items-start gap-4 rounded-3xl border border-border p-5" aria-label="프로필">
      {showImage ? (
        <img
          src={me.profileImageUrl ?? undefined}
          alt=""
          className="size-16 shrink-0 rounded-full object-cover"
          onError={() => setBrokenImageUrl(me.profileImageUrl ?? null)}
        />
      ) : (
        <div
          className="grid size-16 shrink-0 place-items-center rounded-full bg-muted text-2xl font-semibold"
          aria-hidden="true"
        >
          {me.nickname.slice(0, 1)}
        </div>
      )}

      <div className="grid min-w-0 flex-1 gap-1">
        {editing ? (
          <form className="grid gap-3" onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate>
            <FormField
              id="nickname"
              label="닉네임"
              autoComplete="nickname"
              autoFocus
              description="2~20자, 한글·영문·숫자·_"
              error={errors.nickname?.message}
              {...register('nickname')}
            />
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={updateNickname.isPending || unchanged}>
                {updateNickname.isPending ? '저장 중…' : '저장'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={updateNickname.isPending}
                onClick={() => setEditing(false)}
              >
                취소
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex items-center gap-2">
            <h2 className="truncate text-xl font-semibold">{me.nickname}</h2>
            <Button type="button" size="sm" variant="ghost" onClick={startEditing} aria-label="닉네임 수정">
              수정
            </Button>
          </div>
        )}
        <p className="truncate text-sm text-muted-foreground">{me.email}</p>
        {me.provider && <p className="text-xs text-muted-foreground">{PROVIDER_LABELS[me.provider]}</p>}
      </div>
    </section>
  )
}

export default ProfileSection
