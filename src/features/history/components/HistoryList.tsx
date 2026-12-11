import { Link } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import Spinner from '@/components/common/Spinner'
import { Button } from '@/components/ui/button'
import { useHistoryList } from '@/features/history/hooks/useHistory'
import type { HistoryItem } from '@/features/history/types'
import QuestionMeta from '@/features/question/components/QuestionMeta'
import { formatDate } from '@/features/question/date'
import { CONCEPT_TAG_GROUPS, CONCEPT_TAG_LABELS } from '@/features/study/constants'
import type { ConceptTag } from '@/features/study/types'
import { cn } from 'cn'

// 필터에 보여 줄 분야 (온보딩과 같은 순서)
const FILTER_TAGS: ConceptTag[] = CONCEPT_TAG_GROUPS.flatMap((group) => group.tags)

interface HistoryListProps {
  // 선택한 분야 (없으면 전체)
  conceptTag: ConceptTag | undefined
  // 계정 시간대 기준 오늘 ("YYYY-MM-DD")
  today: string
  onConceptTagChange: (conceptTag: ConceptTag | undefined) => void
}

// 항목을 눌렀을 때 갈 곳
// - 노트가 있으면 노트 화면
// - 노트가 없는 오늘 답변이면 오늘의 질문 화면 (피드백 확인·학습 완료를 이어서 할 수 있음)
// - 그 외(지난 미완료 답변 등)는 열 화면이 없어 누를 수 없음
const getItemLink = (item: HistoryItem, today: string): string | null => {
  if (item.noteStatus) return `/notes/${encodeURIComponent(item.answerId)}`
  if (item.answeredDate === today) return '/question'
  return null
}

const getStatusLabel = (item: HistoryItem): string => {
  if (item.learningCompleted) return '학습 완료'
  if (item.feedbackStatus === 'PENDING') return '분석 중'
  if (item.feedbackStatus === 'FAILED') return '분석 실패'
  return '학습 완료 전'
}

// 학습 기록 목록: 최신순, 분야 필터, "더 보기"로 다음 페이지
const HistoryList = ({ conceptTag, today, onConceptTagChange }: HistoryListProps) => {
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
  } = useHistoryList(conceptTag)

  const items = data?.pages.flatMap((page) => page.items) ?? []

  const filterButton = (tag: ConceptTag | undefined, label: string) => {
    const selected = conceptTag === tag
    return (
      <button
        key={tag ?? 'ALL'}
        type="button"
        aria-pressed={selected}
        onClick={() => onConceptTagChange(tag)}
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
    <section className="grid gap-4" aria-label="학습 기록 목록">
      {/* 분야 필터: 가로로 넘겨 봄 */}
      {/* 스크롤바는 숨김 (모바일처럼 밀어서 넘김) */}
      <div
        className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none]"
        role="group"
        aria-label="분야 필터"
      >
        {filterButton(undefined, '전체')}
        {FILTER_TAGS.map((tag) => filterButton(tag, CONCEPT_TAG_LABELS[tag]))}
      </div>

      {isPending && <p className="text-sm text-muted-foreground">기록을 불러오는 중…</p>}

      {isError && items.length === 0 && <ErrorRetry error={error} onRetry={() => void refetch()} />}

      {data && items.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {conceptTag ? '이 분야에서 답한 질문이 아직 없어요.' : '아직 답한 질문이 없어요. 오늘의 질문부터 시작해 보세요.'}
        </p>
      )}

      <ul className="grid gap-3">
        {items.map((item) => {
          const link = getItemLink(item, today)
          const content = (
            <>
              <div className="flex items-center justify-between gap-2">
                <QuestionMeta conceptTag={item.conceptTag} difficulty={item.difficulty} />
                <span
                  className={cn(
                    'shrink-0 text-xs',
                    item.learningCompleted ? 'font-medium text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {getStatusLabel(item)}
                </span>
              </div>
              <p className="font-medium">{item.questionContent}</p>
              <p className="text-xs text-muted-foreground">
                {formatDate(item.answeredDate)}
                {item.noteStatus && ' · 학습 노트 있음'}
              </p>
            </>
          )

          return (
            <li key={item.answerId}>
              {link ? (
                <Link to={link} className="grid gap-2 rounded-3xl bg-muted p-4 transition-colors hover:bg-accent">
                  {content}
                </Link>
              ) : (
                <div className="grid gap-2 rounded-3xl bg-muted p-4">{content}</div>
              )}
            </li>
          )
        })}
      </ul>

      {/* 받아 둔 목록은 그대로 두고 아래에서 다시 시도
          - 다음 페이지 요청이 실패했으면 → 다음 페이지만 다시 (fetchNextPage)
          - 받아 둔 페이지를 새로 받다가 실패했으면 → 받아 둔 페이지 전체를 다시 (refetch) */}
      {isError && items.length > 0 && (
        <ErrorRetry
          error={error}
          onRetry={() => void (isFetchNextPageError ? fetchNextPage() : refetch())}
        />
      )}

      {hasNextPage && !isError && (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {isFetchingNextPage ? (
            <>
              <Spinner />
              불러오는 중…
            </>
          ) : (
            '더 보기'
          )}
        </Button>
      )}
    </section>
  )
}

export default HistoryList
