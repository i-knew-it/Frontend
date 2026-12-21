import { Link, useSearchParams } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import { cn } from 'cn'
import { useGroupRankings } from '@/features/group/hooks/useGroups'
import type { GroupRankingItem, GroupRankings, MyGroupRanking, RankingWeek } from '@/features/group/types'

const TABS: { week: RankingWeek; label: string }[] = [
  { week: 'current', label: '이번 주' },
  { week: 'last', label: '지난주' },
]

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

// "12/14(월)" (YYYY-MM-DD를 그대로 읽어 시간대와 상관없이 같은 날짜로)
const shortDate = (date: string) => {
  const [year, month, day] = date.split('-').map(Number)
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
  return `${month}/${day}(${weekday})`
}

const percent = (rate: number) => `${Math.round(rate * 100)}%`

// 학습한 칸 / 전체 칸 (비공개 그룹이면 null이라 숨김)
const slots = (learned: number | null, total: number | null) =>
  learned != null && total != null ? `${learned} / ${total}칸` : null

const STATUS_TEXT: Record<string, string> = {
  NOT_ENOUGH_MEMBERS: '멤버가 3명 이상이어야 순위에 들어요',
  RANKING_DISABLED: '방장이 순위 참여를 꺼 뒀어요',
  NO_RECORD: '이 주의 기록이 없어요',
}

const PeriodNote = ({ data }: { data: GroupRankings }) => {
  const isLast = data.week === 'LAST'
  return (
    <p className="text-sm text-muted-foreground">
      {shortDate(data.weekStart)} ~ {shortDate(isLast ? data.weekEnd : data.asOf)}
      {isLast
        ? data.finalized
          ? ' · 확정된 순위예요'
          : ' · 아직 확정 전이라 바뀔 수 있어요'
        : ' · 오늘까지 센 순위라 계속 바뀌어요'}
    </p>
  )
}

const MyGroupRow = ({ group }: { group: MyGroupRanking }) => {
  const ranked = group.status === 'RANKED' && group.rank != null
  const slotText = slots(group.learnedSlots, group.totalSlots)
  return (
    <li>
      <Link
        to={`/groups/${group.groupId}`}
        className="flex items-center gap-3 rounded-3xl border border-border p-4 hover:bg-muted"
      >
        <span
          className={cn(
            'grid size-12 shrink-0 place-items-center rounded-full text-sm font-semibold',
            ranked ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
          )}
        >
          {ranked ? `${group.rank}위` : '–'}
        </span>
        <span className="grid min-w-0 gap-0.5">
          <span className="truncate font-medium">{group.name}</span>
          <span className="text-xs text-muted-foreground">
            {group.participationRate != null && `참여율 ${percent(group.participationRate)}`}
            {slotText && ` · ${slotText}`}
            {!ranked && (
              <>
                {group.participationRate != null && <br />}
                {STATUS_TEXT[group.status] ?? '순위에 들지 않았어요'}
              </>
            )}
          </span>
        </span>
      </Link>
    </li>
  )
}

const RankingRow = ({ item }: { item: GroupRankingItem }) => {
  const slotText = slots(item.learnedSlots, item.totalSlots)
  const content = (
    <>
      <span className="w-10 shrink-0 text-center text-lg font-semibold">
        {item.rank <= 3 ? ['🥇', '🥈', '🥉'][item.rank - 1] : item.rank}
        {item.rank <= 3 && <span className="sr-only">{item.rank}위</span>}
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-medium">{item.name}</span>
          {item.visibility === 'PRIVATE' && (
            <span className="shrink-0 text-xs text-muted-foreground" title="비공개 그룹">
              <span aria-hidden="true">🔒</span>
              <span className="sr-only">비공개</span>
            </span>
          )}
          {item.joined && <span className="shrink-0 text-xs text-primary">내 그룹</span>}
        </span>
        <span className="text-xs text-muted-foreground">
          멤버 {item.memberCount}명{slotText && ` · ${slotText}`}
        </span>
      </span>
      <span className="shrink-0 font-semibold">{percent(item.participationRate)}</span>
    </>
  )
  const rowClass = cn('flex items-center gap-3 rounded-2xl px-3 py-3', item.joined && 'bg-primary/5')
  // 멤버가 아닌 비공개 그룹은 들어가도 볼 수 없어서 링크로 만들지 않음
  const canOpen = item.joined || item.visibility === 'PUBLIC'
  return (
    <li>
      {canOpen ? (
        <Link to={`/groups/${item.groupId}`} className={cn(rowClass, 'hover:bg-muted')}>
          {content}
        </Link>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  )
}

// 그룹 간 주간 순위 (/groups/rankings?week=last)
const GroupRankingPage = () => {
  const [params, setParams] = useSearchParams()
  const week: RankingWeek = params.get('week') === 'last' ? 'last' : 'current'
  const rankings = useGroupRankings(week)
  const data = rankings.data

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/groups" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 스터디 그룹
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">그룹 순위</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          주간 참여율로 겨뤄요. 멤버마다 가입한 날부터, 공부한 날 / 공부할 수 있었던 날로 세요.
        </p>
      </header>

      <div className="grid grid-cols-2 rounded-full bg-muted p-1" role="tablist" aria-label="기간">
        {TABS.map((tab) => (
          <button
            key={tab.week}
            type="button"
            role="tab"
            id={`ranking-tab-${tab.week}`}
            aria-selected={week === tab.week}
            aria-controls="ranking-panel"
            onClick={() => setParams(tab.week === 'current' ? {} : { week: tab.week }, { replace: true })}
            className={cn(
              'rounded-full py-2 text-sm font-medium transition-colors',
              week === tab.week ? 'bg-background shadow-sm' : 'text-muted-foreground',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div id="ranking-panel" role="tabpanel" aria-labelledby={`ranking-tab-${week}`} className="grid gap-6">
        {rankings.isPending && <div className="h-40 animate-pulse rounded-3xl bg-muted" aria-label="불러오는 중" />}
        {rankings.isError && <ErrorRetry error={rankings.error} onRetry={() => void rankings.refetch()} />}

        {data && (
          <>
            <PeriodNote data={data} />

            <section className="grid gap-3" aria-labelledby="my-rankings-title">
              <h2 id="my-rankings-title" className="font-semibold">
                내 그룹
              </h2>
              {data.myGroups.length === 0 ? (
                <p className="rounded-3xl bg-muted p-5 text-sm text-muted-foreground">
                  참여한 그룹이 없어요.{' '}
                  <Link to="/groups" className="underline">
                    그룹에 참여
                  </Link>
                  하면 여기서 순위를 볼 수 있어요.
                </p>
              ) : (
                <ul className="grid gap-2">
                  {data.myGroups.map((group) => (
                    <MyGroupRow key={group.groupId} group={group} />
                  ))}
                </ul>
              )}
            </section>

            <section className="grid gap-3" aria-labelledby="all-rankings-title">
              <h2 id="all-rankings-title" className="font-semibold">
                전체 순위 <span className="text-sm font-normal text-muted-foreground">상위 50개</span>
              </h2>
              {data.items.length === 0 ? (
                <p className="rounded-3xl bg-muted p-5 text-sm text-muted-foreground">
                  아직 순위에 든 그룹이 없어요. 활동 중인 멤버가 3명 이상이고 순위 참여를 켠 그룹이 들어요.
                </p>
              ) : (
                <ol className="grid gap-1">
                  {data.items.map((item) => (
                    <RankingRow key={item.groupId} item={item} />
                  ))}
                </ol>
              )}
              <p className="text-xs text-muted-foreground">참여율이 같으면 같은 순위예요.</p>
            </section>
          </>
        )}
      </div>
    </main>
  )
}

export default GroupRankingPage
