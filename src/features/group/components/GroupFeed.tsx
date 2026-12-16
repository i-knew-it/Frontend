import { useEffect, useRef, useState } from 'react'
import ErrorRetry from '@/components/common/ErrorRetry'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'
import MemberAvatar from '@/features/group/components/MemberAvatar'
import { useGroupFeed, useToggleReaction } from '@/features/group/hooks/useGroups'
import type { FeedReaction, GroupFeedItem } from '@/features/group/types'
import { CONCEPT_TAG_LABELS } from '@/features/study/constants'
import type { ConceptTag } from '@/features/study/types'
import { getApiErrorMessage } from '@/utils/apiError'

const REACTIONS: { emoji: FeedReaction; icon: string; label: string }[] = [
  { emoji: 'CLAP', icon: '👏', label: '박수' },
  { emoji: 'FIRE', icon: '🔥', label: '불꽃' },
  { emoji: 'MUSCLE', icon: '💪', label: '힘내' },
]

const conceptLabel = (tag: string | null) =>
  tag && Object.hasOwn(CONCEPT_TAG_LABELS, tag) ? CONCEPT_TAG_LABELS[tag as ConceptTag] : null

// 소식 한 줄 문구 (그룹 소식은 actor가 null)
const feedMessage = (item: GroupFeedItem): { icon: string; text: string } => {
  const name = item.actor?.nickname ?? '알 수 없는 멤버'
  switch (item.type) {
    case 'LEARNED': {
      const tag = conceptLabel(item.conceptTag)
      return { icon: '✅', text: tag ? `${name}님이 ${tag} 공부를 마쳤어요` : `${name}님이 오늘 공부를 마쳤어요` }
    }
    case 'STREAK_MILESTONE':
      return { icon: '🔥', text: `${name}님이 ${item.streak ?? ''}일 연속 공부했어요` }
    case 'GROUP_STREAK_MILESTONE':
      return { icon: '🎉', text: `그룹 스트릭 ${item.streak ?? ''}일을 달성했어요` }
    case 'WEEKLY_RANK':
      return { icon: '🏆', text: `지난주 그룹 순위 ${item.rank ?? ''}위에 올랐어요` }
    default:
      return { icon: '📣', text: '새 소식이 있어요' }
  }
}

// "방금", "5분 전", "3시간 전", "2일 전" (피드는 30일만 보관)
const timeAgo = (iso: string, now: number) => {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return '방금'
  if (minutes < 60) return `${minutes}분 전`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}시간 전`
  return `${Math.floor(hours / 24)}일 전`
}

// 상대 시간의 기준이 되는 지금 시각. 화면을 켜 둔 채 두어도 1분마다 바뀜
const useNow = () => {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60 * 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

interface FeedRowProps {
  item: GroupFeedItem
  now: number
  // 이 소식의 리액션을 보내는 중인지
  pending: boolean
  error: string | null
  onReact: (emoji: FeedReaction, on: boolean) => void
}

const FeedRow = ({ item, now, pending, error, onReact }: FeedRowProps) => {
  const { icon, text } = feedMessage(item)
  return (
    <li className="grid gap-2 border-b border-border pb-3 last:border-b-0">
      <div className="flex items-start gap-3">
        {item.actor ? (
          <MemberAvatar nickname={item.actor.nickname} imageUrl={item.actor.profileImageUrl} />
        ) : (
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-lg">
            {icon}
          </span>
        )}
        <div className="grid min-w-0 gap-0.5">
          <p className="text-sm">
            {item.actor && (
              <span aria-hidden="true" className="mr-1">
                {icon}
              </span>
            )}
            {text}
          </p>
          <time dateTime={item.createdAt} className="text-xs text-muted-foreground">
            {timeAgo(item.createdAt, now)}
          </time>
        </div>
      </div>
      <div className="flex gap-2 pl-13" role="group" aria-label="응원하기">
        {REACTIONS.map(({ emoji, icon: reactionIcon, label }) => {
          const count = item.reactions[emoji] ?? 0
          const mine = item.myReactions.includes(emoji)
          return (
            <button
              key={emoji}
              type="button"
              aria-pressed={mine}
              aria-label={`${label} ${count}개${mine ? ', 내가 누름' : ''}`}
              disabled={pending}
              onClick={() => onReact(emoji, !mine)}
              className={cn(
                'flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition-colors disabled:opacity-60',
                mine ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground',
              )}
            >
              <span aria-hidden="true">{reactionIcon}</span>
              {count > 0 && <span>{count}</span>}
            </button>
          )
        })}
      </div>
      {error && (
        <p className="pl-13 text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </li>
  )
}

// 활동 피드: 멤버들의 학습 완료·스트릭 달성, 그룹 스트릭·순위 소식과 응원 리액션
const GroupFeed = ({ groupId }: { groupId: string }) => {
  const feed = useGroupFeed(groupId, true)
  const toggle = useToggleReaction()
  // 같은 소식의 리액션은 한 번에 하나씩 (늦게 온 응답이 새 상태를 덮어쓰지 않게)
  // ref는 같은 순간 두 번 눌러도 막고, state는 버튼을 끄는 데 씀
  const pendingRef = useRef(new Set<string>())
  const [pendingIds, setPendingIds] = useState<string[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const items = feed.data?.pages.flatMap((page) => page.items) ?? []
  const now = useNow()

  const handleReact = async (feedId: string, emoji: FeedReaction, on: boolean) => {
    if (pendingRef.current.has(feedId)) return
    pendingRef.current.add(feedId)
    setPendingIds((ids) => [...ids, feedId])
    setErrors((prev) => {
      const next = { ...prev }
      delete next[feedId]
      return next
    })
    try {
      await toggle.mutateAsync({ groupId, feedId, emoji, on })
    } catch (error) {
      setErrors((prev) => ({ ...prev, [feedId]: getApiErrorMessage(error) }))
    } finally {
      pendingRef.current.delete(feedId)
      setPendingIds((ids) => ids.filter((id) => id !== feedId))
    }
  }

  return (
    <section className="grid gap-3" aria-labelledby="feed-title">
      <h2 id="feed-title" className="font-semibold">
        활동 피드
      </h2>
      {feed.isPending && <div className="h-28 animate-pulse rounded-3xl bg-muted" aria-label="피드 불러오는 중" />}
      {feed.isError && !feed.isFetchNextPageError && (
        <ErrorRetry error={feed.error} onRetry={() => void feed.refetch()} />
      )}
      {feed.data && items.length === 0 && (
        <p className="rounded-3xl bg-muted p-5 text-sm text-muted-foreground">
          아직 소식이 없어요. 오늘 공부를 마치면 여기에 올라와요.
        </p>
      )}
      {items.length > 0 && (
        <ul className="grid gap-3 rounded-3xl border border-border p-5">
          {items.map((item) => (
            <FeedRow
              key={item.feedId}
              item={item}
              now={now}
              pending={pendingIds.includes(item.feedId)}
              error={errors[item.feedId] ?? null}
              onReact={(emoji, on) => void handleReact(item.feedId, emoji, on)}
            />
          ))}
        </ul>
      )}
      {/* 다음 페이지를 받다 실패하면 받아 둔 소식은 두고 다시 시도만 보여 줌 */}
      {feed.isFetchNextPageError && (
        <ErrorRetry error={feed.error} onRetry={() => void feed.fetchNextPage()} />
      )}
      {feed.hasNextPage && !feed.isFetchNextPageError && (
        <Button
          type="button"
          variant="outline"
          disabled={feed.isFetchingNextPage}
          onClick={() => void feed.fetchNextPage()}
        >
          {feed.isFetchingNextPage ? '불러오는 중…' : '더 보기'}
        </Button>
      )}
      <p className="text-xs text-muted-foreground">소식은 30일 동안 보관돼요.</p>
    </section>
  )
}

export default GroupFeed
