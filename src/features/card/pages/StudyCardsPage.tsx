import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import FormError from '@/components/common/FormError'
import Spinner from '@/components/common/Spinner'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/features/auth/authStore'
import FlipCard from '@/features/card/components/FlipCard'
import { useCardList, useChangeCardStatus } from '@/features/card/hooks/useCards'
import type { ReviewStatus } from '@/features/card/types'
import { CONCEPT_TAG_GROUPS, CONCEPT_TAG_LABELS } from '@/features/study/constants'
import type { ConceptTag } from '@/features/study/types'
import { getApiErrorCode, getApiErrorMessage } from '@/utils/apiError'
import { cn } from 'cn'

// 필터에 보여 줄 분야 (온보딩과 같은 순서)
const FILTER_TAGS: ConceptTag[] = CONCEPT_TAG_GROUPS.flatMap((group) => group.tags)

// in 대신 Object.hasOwn: in은 물려받은 속성(constructor 등)도 참으로 봐서 ?tag=constructor가 통과함
const isConceptTag = (value: string | null): value is ConceptTag =>
  !!value && Object.hasOwn(CONCEPT_TAG_LABELS, value)

// 이만큼 옆으로 밀면 스와이프로 봄 (그보다 짧으면 탭)
const SWIPE_THRESHOLD = 50
// 남은 카드가 이만큼이면 다음 페이지를 미리 받음
const PREFETCH_REMAINING = 3

const STATUS_BUTTONS: { status: Exclude<ReviewStatus, 'DEFAULT'>; label: string }[] = [
  { status: 'REVIEW_AGAIN', label: '다시 보기' },
  { status: 'UNDERSTOOD', label: '이해했어요' },
]

const STATUS_BADGES: Partial<Record<ReviewStatus, string>> = {
  REVIEW_AGAIN: '다시 보기',
  UNDERSTOOD: '이해했어요',
}

// 스터디 카드 화면 (/cards)
// 보고 있는 분야·카드를 주소(?tag=&card=)에 담아서, 노트를 보고 뒤로 와도 같은 카드가 보이게 함
const StudyCardsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const userId = useAuthStore((state) => state.user?.id)

  const tagParam = searchParams.get('tag')
  const conceptTag = isConceptTag(tagParam) ? tagParam : undefined
  const cardParam = searchParams.get('card')

  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useCardList(conceptTag)
  const statusMutation = useChangeCardStatus()
  // 오류는 요청한 카드에 묶어 둠 (다른 카드로 넘어간 뒤 늦게 실패해도 그 카드 아래에 뜨지 않게)
  const [statusError, setStatusError] = useState<{ cardId: string; message: string } | null>(null)
  // 같은 렌더 안에서 상태 변경이 두 번 나가지 않게 (state는 다음 렌더에 바뀌므로 ref로 막음)
  const changingRef = useRef(false)

  const cards = data?.pages.flatMap((page) => page.items) ?? []
  // 위치는 번호가 아니라 카드 id로 기억함 (목록을 새로 받아 순서가 바뀌어도 보던 카드를 그대로 보여 줌)
  const foundIndex = cardParam ? cards.findIndex((card) => card.cardId === cardParam) : -1
  // 주소의 카드가 아직 받지 않은 뒤쪽 페이지에 있을 수 있음 → 찾을 때까지 다음 페이지를 받음
  // 목록 끝까지 확인하기 전에는 다른 카드를 보여 주지 않음
  // (다음 페이지가 실패해도 주소의 카드 id를 그대로 두고, 다시 시도하면 이어서 찾음)
  const isCardUnresolved = !!cardParam && foundIndex === -1 && !!hasNextPage
  const isSeekingCard = isCardUnresolved && !isFetchNextPageError
  const index = foundIndex === -1 ? 0 : foundIndex
  const card = isCardUnresolved ? undefined : cards[index]

  // 일부 값만 바꾸고 나머지는 유지 (replace: 카드를 넘길 때마다 방문 기록이 쌓이지 않게)
  // 이펙트에서도 쓰므로 ref로 최신 함수를 들고 있음
  const updateParams = (changes: Record<string, string | undefined>) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
        return next
      },
      { replace: true },
    )
  }

  const updateParamsRef = useRef(updateParams)
  useEffect(() => {
    updateParamsRef.current = updateParams
  })

  const goTo = (nextIndex: number) => {
    const next = cards[nextIndex]
    if (!next) return
    updateParams({ card: next.cardId })
  }
  const canGoPrev = index > 0
  const canGoNext = index < cards.length - 1

  // 끝에 가까워지면 다음 페이지를 미리 받음 (실패했으면 버튼으로 다시 시도할 때까지 멈춤)
  useEffect(() => {
    if (
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError &&
      cards.length > 0 &&
      (isSeekingCard || index >= cards.length - PREFETCH_REMAINING)
    ) {
      void fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, cards.length, index, isSeekingCard, fetchNextPage])

  // 보여 주는 카드를 주소에 기록함 (주소에 카드가 없거나, 목록 끝까지 확인했는데도 없는 카드일 때)
  // 그래야 첫 카드에서 노트로 갔다가 돌아와도, 그사이 순서가 바뀌었든 같은 카드가 보임
  const shownCardId = card?.cardId
  useEffect(() => {
    if (shownCardId && shownCardId !== cardParam) updateParamsRef.current({ card: shownCardId })
  }, [shownCardId, cardParam])

  // 키보드 ←/→ 로 넘기기
  const goToRef = useRef(goTo)
  useEffect(() => {
    goToRef.current = goTo
  })
  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, [role="group"]')) return
      goToRef.current(index + (event.key === 'ArrowRight' ? 1 : -1))
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [index])

  // 좌우 스와이프로 넘기기 (손가락이든 마우스든 같은 방식)
  const swipeStartX = useRef<number | null>(null)
  const ignoreClickRef = useRef(false)
  const handlePointerDown = (event: PointerEvent) => {
    swipeStartX.current = event.clientX
    ignoreClickRef.current = false
  }
  const handlePointerUp = (event: PointerEvent) => {
    if (swipeStartX.current === null) return
    const dx = event.clientX - swipeStartX.current
    swipeStartX.current = null
    if (Math.abs(dx) < SWIPE_THRESHOLD) return
    // 밀어서 넘긴 뒤에 따라오는 클릭으로 카드가 뒤집히지 않게
    ignoreClickRef.current = true
    goTo(index + (dx < 0 ? 1 : -1))
  }
  const shouldIgnoreClick = () => {
    const ignore = ignoreClickRef.current
    ignoreClickRef.current = false
    return ignore
  }

  // 누른 상태를 다시 누르면 표시 해제 (DEFAULT)
  const changeStatus = async (status: Exclude<ReviewStatus, 'DEFAULT'>) => {
    if (!card || !userId || changingRef.current) return
    const cardId = card.cardId
    changingRef.current = true
    setStatusError(null)
    try {
      await statusMutation.mutateAsync({
        cardId,
        status: card.reviewStatus === status ? 'DEFAULT' : status,
        userId,
      })
    } catch (error) {
      setStatusError({ cardId, message: getApiErrorMessage(error) })
      // 403: 이미 없는 카드 → 목록을 새로 받음
      if (getApiErrorCode(error) === 'FORBIDDEN') void refetch()
    } finally {
      changingRef.current = false
    }
  }

  const filterButton = (tag: ConceptTag | undefined, label: string) => {
    const selected = conceptTag === tag
    return (
      <button
        key={tag ?? 'ALL'}
        type="button"
        aria-pressed={selected}
        // 분야를 바꾸면 그 분야의 첫 카드부터
        onClick={() => {
          updateParams({ tag, card: undefined })
        }}
        className={cn(
          'shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
          selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground',
        )}
      >
        {label}
      </button>
    )
  }

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/home" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 홈
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">스터디 카드</h1>
        <p className="mt-1 text-sm text-muted-foreground">학습을 마친 질문을 카드로 다시 떠올려 보세요.</p>
      </header>

      {/* 분야 필터: 가로로 넘겨 봄 (스크롤바는 숨김) */}
      <div
        className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none]"
        role="group"
        aria-label="분야 필터"
      >
        {filterButton(undefined, '전체')}
        {FILTER_TAGS.map((tag) => filterButton(tag, CONCEPT_TAG_LABELS[tag]))}
      </div>

      {(isPending || isSeekingCard) && <p className="text-sm text-muted-foreground">카드를 불러오는 중…</p>}

      {isError && cards.length === 0 && <ErrorRetry error={error} onRetry={() => void refetch()} />}

      {/* 주소의 카드를 찾다가 다음 페이지가 실패함 → 다시 시도하면 이어서 찾음 */}
      {isCardUnresolved && isFetchNextPageError && (
        <ErrorRetry error={error} onRetry={() => void fetchNextPage()} />
      )}

      {data && cards.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {conceptTag
            ? '이 분야의 카드가 아직 없어요.'
            : '아직 카드가 없어요. 오늘의 질문을 풀고 학습을 완료하면 카드가 생겨요.'}
        </p>
      )}

      {card && (
        <section className="grid gap-4" aria-label="카드">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            {/* 다음 페이지가 남아 있으면 전체 개수를 아직 모름 */}
            <span aria-live="polite">
              {index + 1} / {cards.length}
              {hasNextPage && '+'}
            </span>
            {STATUS_BADGES[card.reviewStatus] && (
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                {STATUS_BADGES[card.reviewStatus]}
              </span>
            )}
          </div>

          {/* 세로 스크롤은 그대로 두고 가로로 미는 것만 스와이프로 씀 */}
          <div
            className="touch-pan-y"
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => (swipeStartX.current = null)}
          >
            <FlipCard key={card.cardId} card={card} shouldIgnoreClick={shouldIgnoreClick} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            {STATUS_BUTTONS.map(({ status, label }) => {
              const active = card.reviewStatus === status
              return (
                <Button
                  key={status}
                  type="button"
                  variant={active ? 'default' : 'outline'}
                  aria-pressed={active}
                  disabled={statusMutation.isPending}
                  onClick={() => void changeStatus(status)}
                >
                  {label}
                </Button>
              )
            })}
          </div>
          <FormError message={statusError?.cardId === card.cardId ? statusError.message : null} />

          <div className="flex items-center justify-between">
            <Button type="button" variant="ghost" disabled={!canGoPrev} onClick={() => goTo(index - 1)}>
              ← 이전
            </Button>
            <Link
              to={`/notes/${encodeURIComponent(card.answerId)}`}
              className="text-sm text-muted-foreground underline underline-offset-4"
            >
              그날 학습 노트
            </Link>
            <Button
              type="button"
              variant="ghost"
              disabled={!canGoNext}
              onClick={() => goTo(index + 1)}
            >
              {!canGoNext && isFetchingNextPage ? <Spinner /> : '다음 →'}
            </Button>
          </div>

          {/* 다음 페이지 또는 받아 둔 목록 새로 받기가 실패하면 여기서 다시 시도 */}
          {isError && (
            <ErrorRetry
              error={error}
              onRetry={() => void (isFetchNextPageError ? fetchNextPage() : refetch())}
            />
          )}
        </section>
      )}
    </main>
  )
}

export default StudyCardsPage
