import { useRef, useState, type ChangeEvent } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import FormError from '@/components/common/FormError'
import FormField from '@/features/auth/components/FormField'
import { Button } from '@/components/ui/button'
import { nicknameSchema, type NicknameForm } from '@/features/auth/schemas'
import type { User } from '@/features/auth/types'
import { ME_KEY } from '@/features/auth/hooks/useMe'
import { PROFILE_IMAGE_MAX_BYTES, PROFILE_IMAGE_TYPES, StorageUploadError } from '@/features/mypage/api'
import { useRemoveProfileImage, useUpdateNickname, useUploadProfileImage } from '@/features/mypage/hooks/useMyPage'
import { getApiErrorMessage } from '@/utils/apiError'

const PROVIDER_LABELS = {
  EMAIL: '이메일로 가입',
  GOOGLE: '구글로 가입',
  KAKAO: '카카오로 가입',
} as const

const isProfileImageType = (type: string): boolean => (PROFILE_IMAGE_TYPES as readonly string[]).includes(type)

// 고른 파일을 올리기 전에 검사 (서버와 같은 규칙) → 문제가 있으면 안내 문구
const checkImageFile = (file: File): string | null => {
  if (!isProfileImageType(file.type)) return 'PNG, JPG, WEBP 사진만 올릴 수 있어요.'
  if (file.size === 0) return '빈 파일은 올릴 수 없어요.'
  if (file.size > PROFILE_IMAGE_MAX_BYTES) return '2MB 이하의 사진만 올릴 수 있어요.'
  return null
}

// 저장소에 직접 올리다 실패한 경우는 우리 서버의 오류 응답이 아니라서 따로 문구를 꺼냄
const getImageErrorMessage = (error: unknown): string =>
  error instanceof StorageUploadError ? error.message : getApiErrorMessage(error)

interface ProfileSectionProps {
  me: User
}

// 프로필: 사진(없으면 닉네임 첫 글자), 닉네임(바로 수정), 이메일과 가입 방식
const ProfileSection = ({ me }: ProfileSectionProps) => {
  const [editing, setEditing] = useState(false)
  // 사진 주소는 1시간 뒤 만료됨 → 못 불러온 주소는 기억해 두고 첫 글자를 보여 줌
  const [brokenImageUrl, setBrokenImageUrl] = useState<string | null>(null)
  const showImage = !!me.profileImageUrl && me.profileImageUrl !== brokenImageUrl
  const queryClient = useQueryClient()
  // 만료된 주소면 내 정보를 다시 받아 새 주소를 받음. 한 번만 (저장소가 꺼져 있으면 계속 실패해서 끝없이 다시 받게 됨)
  const refetchedForImageRef = useRef(false)
  const handleImageError = () => {
    setBrokenImageUrl(me.profileImageUrl ?? null)
    if (refetchedForImageRef.current) return
    refetchedForImageRef.current = true
    void queryClient.invalidateQueries({ queryKey: [...ME_KEY, me.id] })
  }

  // 사진 바꾸기·지우기 (둘 중 하나가 진행 중이면 다른 것도 막음)
  const uploadImage = useUploadProfileImage()
  const removeImage = useRemoveProfileImage()
  const imageBusyRef = useRef(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageBusy = uploadImage.isPending || removeImage.isPending

  const runImageAction = async (action: () => Promise<unknown>) => {
    if (imageBusyRef.current) return
    imageBusyRef.current = true
    setImageError(null)
    try {
      await action()
      // 새 사진은 다시 불러와 봄 (전에 못 불러온 적이 있어도)
      refetchedForImageRef.current = false
    } catch (error) {
      setImageError(getImageErrorMessage(error))
    } finally {
      imageBusyRef.current = false
    }
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // 같은 파일을 다시 골라도 change가 일어나도록 비워 둠
    e.target.value = ''
    if (!file || imageBusyRef.current) return
    const problem = checkImageFile(file)
    if (problem) {
      setImageError(problem)
      return
    }
    void runImageAction(() => uploadImage.mutateAsync(file))
  }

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
      <div className="grid shrink-0 justify-items-center gap-1">
        {showImage ? (
          <img
            src={me.profileImageUrl ?? undefined}
            alt=""
            className="size-16 rounded-full object-cover"
            onError={handleImageError}
          />
        ) : (
          <div
            className="grid size-16 place-items-center rounded-full bg-muted text-2xl font-semibold"
            aria-hidden="true"
          >
            {me.nickname.slice(0, 1)}
          </div>
        )}
        {/* 파일 고르기 창은 숨긴 input을 버튼으로 엶 (기본 input 모양은 바꾸기 어려움) */}
        <input
          ref={fileInputRef}
          type="file"
          accept={PROFILE_IMAGE_TYPES.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={handleFileChange}
        />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-xs"
          disabled={imageBusy}
          onClick={() => fileInputRef.current?.click()}
        >
          {uploadImage.isPending ? '올리는 중…' : '사진 변경'}
        </Button>
        {me.profileImageUrl && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-xs text-muted-foreground"
            disabled={imageBusy}
            onClick={() => void runImageAction(() => removeImage.mutateAsync())}
          >
            {removeImage.isPending ? '지우는 중…' : '사진 삭제'}
          </Button>
        )}
      </div>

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
        <FormError message={imageError} />
        <p className="text-xs text-muted-foreground">사진은 PNG·JPG·WEBP, 2MB 이하</p>
      </div>
    </section>
  )
}

export default ProfileSection
