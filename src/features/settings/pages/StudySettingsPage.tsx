import { useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import FormError from '@/components/common/FormError'
import { Button } from '@/components/ui/button'
import OptionButton from '@/features/onboarding/components/OptionButton'
import { useAuthStore } from '@/features/auth/authStore'
import { useUpdateUserSettings, useUserSettings } from '@/features/settings/hooks/useUserSettings'
import type { FieldLevel } from '@/features/settings/types'
import { CONCEPT_TAG_GROUPS, CONCEPT_TAG_LABELS, LEVEL_LABELS, LEVELS } from '@/features/study/constants'
import type { ConceptTag, LevelType } from '@/features/study/types'
import { getApiErrorMessage } from '@/utils/apiError'

// 고치는 중인 설정. 새로 고른 분야는 아직 수준이 없을 수 있음
interface Draft {
  tags: ConceptTag[]
  levels: Partial<Record<ConceptTag, LevelType>>
}

const toDraft = (fields: FieldLevel[]): Draft => ({
  tags: fields.map((f) => f.conceptTag),
  levels: Object.fromEntries(fields.map((f) => [f.conceptTag, f.level])),
})

// 서버 값과 같은지 (순서는 서버가 처음 고른 순서를 유지하므로 비교하지 않음)
const isSameAsSaved = (draft: Draft, saved: FieldLevel[]): boolean =>
  draft.tags.length === saved.length && saved.every((f) => draft.levels[f.conceptTag] === f.level && draft.tags.includes(f.conceptTag))

// 학습 설정 (/settings/study): 공부할 분야와 분야별 수준 바꾸기
const StudySettingsPage = () => {
  const { data: settings, isPending, isError, error, refetch } = useUserSettings()
  const { mutateAsync: update, isPending: isSaving } = useUpdateUserSettings()

  // null이면 서버에 저장된 값 그대로
  const [draft, setDraft] = useState<Draft | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const current = draft ?? (settings ? toDraft(settings.fields) : null)
  const changed = !!settings && !!draft && !isSameAsSaved(draft, settings.fields)

  // 바로 전 값을 기준으로 바꿈 (화면에 그려진 값 기준으로 바꾸면, 다시 그려지기 전에 두 번 누를 때 앞의 변경이 사라짐)
  const edit = (change: (prev: Draft) => Draft) => {
    if (!settings) return
    setMessage(null)
    setSaved(false)
    setDraft((prev) => change(prev ?? toDraft(settings.fields)))
  }

  const toggleTag = (tag: ConceptTag) =>
    edit((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag],
    }))

  const selectLevel = (tag: ConceptTag, level: LevelType) =>
    edit((prev) => ({ ...prev, levels: { ...prev.levels, [tag]: level } }))

  const handleSave = async () => {
    if (!current || !changed || isSaving) return
    if (current.tags.length === 0) {
      setMessage('분야를 1개 이상 골라 주세요.')
      return
    }
    const fields = current.tags.flatMap((tag) => {
      const level = current.levels[tag]
      return level ? [{ conceptTag: tag, level }] : []
    })
    if (fields.length !== current.tags.length) {
      setMessage('새로 고른 분야의 수준을 골라 주세요.')
      return
    }
    setMessage(null)
    try {
      await update({ body: { fields }, userId: useAuthStore.getState().user?.id })
      setDraft(null)
      setSaved(true)
    } catch (e) {
      setMessage(getApiErrorMessage(e))
    }
  }

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/settings" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 설정
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">학습 설정</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          바꾼 설정은 다음 질문부터 적용돼요. 오늘의 질문이 이미 정해졌다면 오늘 질문은 그대로예요.
        </p>
      </header>

      {isPending && (
        <div className="grid gap-3" aria-label="불러오는 중">
          <div className="h-24 w-full animate-pulse rounded-3xl bg-muted" />
          <div className="h-24 w-full animate-pulse rounded-3xl bg-muted" />
        </div>
      )}

      {isError && <ErrorRetry error={error} onRetry={() => void refetch()} />}

      {current && (
        <div className="grid gap-6">
          <section className="grid gap-5">
            <h2 className="font-medium">공부할 분야</h2>
            {CONCEPT_TAG_GROUPS.map((group) => (
              <div key={group.title}>
                <h3 className="mb-3 text-sm text-muted-foreground">{group.title}</h3>
                <div className="flex flex-wrap gap-2">
                  {group.tags.map((tag) => (
                    <OptionButton
                      key={tag}
                      selected={current.tags.includes(tag)}
                      disabled={isSaving}
                      onClick={() => toggleTag(tag)}
                    >
                      {CONCEPT_TAG_LABELS[tag]}
                    </OptionButton>
                  ))}
                </div>
              </div>
            ))}
          </section>

          {current.tags.length > 0 && (
            <section className="grid gap-5">
              <h2 className="font-medium">분야별 수준</h2>
              {current.tags.map((tag) => (
                <div key={tag}>
                  <h3 className="mb-3 text-sm">{CONCEPT_TAG_LABELS[tag]}</h3>
                  <div className="grid grid-cols-3 gap-2" role="group" aria-label={`${CONCEPT_TAG_LABELS[tag]} 수준`}>
                    {LEVELS.map((level) => (
                      <OptionButton
                        key={level}
                        selected={current.levels[tag] === level}
                        disabled={isSaving}
                        onClick={() => selectLevel(tag, level)}
                      >
                        {LEVEL_LABELS[level]}
                      </OptionButton>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* 하단 버튼: 화면 아래에 붙어 있도록 */}
          <div className="sticky bottom-0 -mx-6 grid gap-3 bg-background px-6 pt-4 pb-6">
            <FormError message={message} />
            {saved && !changed && (
              <p role="status" className="text-sm">
                저장했어요. 다음 질문부터 적용돼요.
              </p>
            )}
            <div className="flex gap-2">
              {changed && (
                <Button type="button" variant="outline" size="lg" className="flex-1" disabled={isSaving} onClick={() => { setMessage(null); setDraft(null) }}>
                  되돌리기
                </Button>
              )}
              <Button type="button" size="lg" className="flex-[2]" disabled={!changed || isSaving} onClick={() => void handleSave()}>
                {isSaving ? '저장 중…' : '저장'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default StudySettingsPage
