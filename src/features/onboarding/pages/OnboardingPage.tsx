import { useState } from 'react'
import { completeOnboarding } from '@/features/onboarding/api'
import FormError from '@/features/auth/components/FormError'
import OptionButton from '@/features/onboarding/components/OptionButton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CONCEPT_TAG_GROUPS, CONCEPT_TAG_LABELS, LEVEL_LABELS, LEVELS } from '@/features/study/constants'
import { useAuthStore } from '@/features/auth/authStore'
import type { ConceptTag, LevelType } from '@/features/study/types'
import { getApiErrorCode, getApiErrorMessage } from '@/utils/apiError'

const STEPS = [
  { title: '어떤 분야를 공부할까요?', description: '여러 개를 골라도 돼요. 고른 분야에서 매일 질문이 나와요.' },
  { title: '분야별 수준을 알려주세요', description: '수준에 맞는 질문을 골라 드려요.' },
  { title: '언제 질문을 받을까요?', description: '정한 시각에 오늘의 질문을 알려 드려요.' },
]

const DEFAULT_NOTIFY_AT = '09:00'

const OnboardingPage = () => {
  const [step, setStep] = useState(0)
  const [selectedTags, setSelectedTags] = useState<ConceptTag[]>([])
  const [levels, setLevels] = useState<Partial<Record<ConceptTag, LevelType>>>({})
  const [notify, setNotify] = useState(true)
  const [notifyAt, setNotifyAt] = useState(DEFAULT_NOTIFY_AT)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const toggleTag = (tag: ConceptTag) => {
    setError(null)
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    )
  }

  const selectLevel = (tag: ConceptTag, level: LevelType) => {
    setError(null)
    setLevels((prev) => ({ ...prev, [tag]: level }))
  }

  // 단계별 검사. 통과하면 null, 아니면 안내 문구
  const validateStep = (): string | null => {
    if (step === 0 && selectedTags.length === 0) return '분야를 1개 이상 골라 주세요.'
    if (step === 1 && selectedTags.some((tag) => !levels[tag])) return '모든 분야의 수준을 골라 주세요.'
    if (step === 2 && notify && !/^([01]\d|2[0-3]):[0-5]\d$/.test(notifyAt)) return '알림 시각을 골라 주세요.'
    return null
  }

  // 온보딩이 끝났다고 표시하면 ProtectedRoute가 /home으로 이동시킴
  // (백엔드는 완료 응답에 사용자 정보를 주지 않으므로 직접 갱신)
  // 요청 도중 계정이 바뀌었으면 다른 사람을 완료 처리하지 않도록, 요청을 보낸 사용자일 때만 갱신
  const markCompleted = (submittedUserId: string | undefined) => {
    const { user, setUser } = useAuthStore.getState()
    if (user && user.id === submittedUserId) setUser({ ...user, onboardingCompleted: true })
  }

  const submit = async () => {
    const submittedUserId = useAuthStore.getState().user?.id
    setIsSubmitting(true)
    try {
      await completeOnboarding({
        // 선택한 순서대로 보냄 (2단계 검사를 통과했으므로 모든 분야에 수준이 있음)
        fields: selectedTags.flatMap((tag) => {
          const level = levels[tag]
          return level ? [{ conceptTag: tag, level }] : []
        }),
        notifyAt: notify ? notifyAt : undefined,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      })
      markCompleted(submittedUserId)
    } catch (err) {
      // 다른 탭에서 이미 끝낸 경우 등. 완료된 것으로 보고 홈으로 보냄
      if (getApiErrorCode(err) === 'ONBOARDING_ALREADY_DONE') {
        markCompleted(submittedUserId)
        return
      }
      setError(getApiErrorMessage(err))
      setIsSubmitting(false)
    }
  }

  const handleNext = () => {
    const message = validateStep()
    if (message) {
      setError(message)
      return
    }
    setError(null)
    if (step < STEPS.length - 1) setStep(step + 1)
    else void submit()
  }

  // 버튼 클릭과 Enter 키(알림 시각 입력 중)가 같은 검사를 거치도록 폼 제출로 처리
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    handleNext()
  }

  const handlePrev = () => {
    setError(null)
    setStep(step - 1)
  }

  const isLastStep = step === STEPS.length - 1

  return (
    <main>
      <form className="flex min-h-svh flex-col px-6 pt-8" onSubmit={handleSubmit} noValidate>
      {/* 진행 표시 */}
      <div className="mb-8">
        <p className="mb-2 text-sm text-muted-foreground">
          {step + 1} / {STEPS.length}
        </p>
        <div className="flex gap-1.5" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span
              key={s.title}
              className={i <= step ? 'h-1 flex-1 rounded-full bg-primary' : 'h-1 flex-1 rounded-full bg-muted'}
            />
          ))}
        </div>
      </div>

      <h1 className="text-2xl font-semibold">{STEPS[step].title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{STEPS[step].description}</p>

      <div className="mt-8 flex-1">
        {step === 0 && (
          <div className="grid gap-6">
            {CONCEPT_TAG_GROUPS.map((group) => (
              <section key={group.title}>
                <h2 className="mb-3 text-sm font-medium text-muted-foreground">{group.title}</h2>
                <div className="flex flex-wrap gap-2">
                  {group.tags.map((tag) => (
                    <OptionButton
                      key={tag}
                      selected={selectedTags.includes(tag)}
                      onClick={() => toggleTag(tag)}
                    >
                      {CONCEPT_TAG_LABELS[tag]}
                    </OptionButton>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-6">
            {selectedTags.map((tag) => (
              <section key={tag}>
                <h2 className="mb-3 font-medium">{CONCEPT_TAG_LABELS[tag]}</h2>
                <div className="grid grid-cols-3 gap-2" role="group" aria-label={`${CONCEPT_TAG_LABELS[tag]} 수준`}>
                  {LEVELS.map((level) => (
                    <OptionButton
                      key={level}
                      selected={levels[tag] === level}
                      onClick={() => selectLevel(tag, level)}
                    >
                      {LEVEL_LABELS[level]}
                    </OptionButton>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-6">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="알림 받기">
              <OptionButton selected={notify} onClick={() => setNotify(true)}>
                알림 받기
              </OptionButton>
              <OptionButton selected={!notify} onClick={() => setNotify(false)}>
                받지 않기
              </OptionButton>
            </div>
            {notify ? (
              <div className="grid gap-2">
                <Label htmlFor="notifyAt">알림 시각</Label>
                <Input
                  id="notifyAt"
                  type="time"
                  value={notifyAt}
                  onChange={(e) => {
                    setError(null)
                    setNotifyAt(e.target.value)
                  }}
                />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                알림 없이도 홈에서 오늘의 질문을 언제든 열 수 있어요. 설정에서 나중에 켤 수 있어요.
              </p>
            )}
          </div>
        )}
      </div>

      {/* 하단 버튼: 화면 아래에 붙어 있도록 */}
      <div className="sticky bottom-0 -mx-6 grid gap-3 bg-background px-6 pt-4 pb-6">
        <FormError message={error} />
        <div className="flex gap-2">
          {step > 0 && (
            <Button type="button" variant="outline" size="lg" className="flex-1" onClick={handlePrev} disabled={isSubmitting}>
              이전
            </Button>
          )}
          <Button type="submit" size="lg" className="flex-[2]" disabled={isSubmitting}>
            {isLastStep ? (isSubmitting ? '저장 중…' : '시작하기') : '다음'}
          </Button>
        </div>
      </div>
      </form>
    </main>
  )
}

export default OnboardingPage
