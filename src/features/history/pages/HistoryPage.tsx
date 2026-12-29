import { Link, useSearchParams } from 'react-router-dom'
import HistoryCalendar from '@/features/history/components/HistoryCalendar'
import HistoryList from '@/features/history/components/HistoryList'
import { useAuthStore } from '@/features/auth/authStore'
import { isValidMonth } from '@/features/history/month'
import { useToday } from '@/features/question/hooks/useToday'
import { CONCEPT_TAG_LABELS } from '@/features/study/constants'
import type { ConceptTag } from '@/features/study/types'
import { cn } from 'cn'

type View = 'calendar' | 'list'

const TABS: { view: View; label: string }[] = [
  { view: 'calendar', label: '캘린더' },
  { view: 'list', label: '목록' },
]

// in 대신 Object.hasOwn: in은 물려받은 속성(constructor 등)도 참으로 봐서 ?tag=constructor가 통과함
const isConceptTag = (value: string | null): value is ConceptTag =>
  !!value && Object.hasOwn(CONCEPT_TAG_LABELS, value)

// 학습 기록 화면 (/history)
// 보고 있는 탭·달·분야를 주소(?view=&month=&tag=)에 담아서, 노트를 보고 뒤로 돌아와도 같은 화면이 유지되게 함
const HistoryPage = () => {
  const [searchParams, setSearchParams] = useSearchParams()

  // 계정 시간대 기준 오늘·이번 달 (서버가 답변 날짜를 정하는 기준과 같음)
  const timezone = useAuthStore((state) => state.user?.timezone)
  const today = useToday(timezone)
  const thisMonth = today.slice(0, 7)

  const view: View = searchParams.get('view') === 'list' ? 'list' : 'calendar'
  // 주소에 잘못된 값이나 아직 오지 않은 달이 있으면 기본값(이번 달·전체)으로
  // ("YYYY-MM"은 글자 순서와 날짜 순서가 같아서 문자열로 비교해도 됨)
  const monthParam = searchParams.get('month')
  const month = isValidMonth(monthParam) && monthParam <= thisMonth ? monthParam : thisMonth
  const tagParam = searchParams.get('tag')
  const conceptTag = isConceptTag(tagParam) ? tagParam : undefined

  // 일부 값만 바꾸고 나머지는 유지 (replace: 탭·달을 바꿀 때마다 방문 기록이 쌓이지 않게)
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

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/home" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 홈
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">학습 기록</h1>
      </header>

      {/* 캘린더 / 목록 전환 */}
      <div className="grid grid-cols-2 rounded-full bg-muted p-1" role="tablist" aria-label="보기 방식">
        {TABS.map((tab) => (
          <button
            key={tab.view}
            type="button"
            role="tab"
            id={`history-tab-${tab.view}`}
            aria-selected={view === tab.view}
            aria-controls="history-panel"
            onClick={() => updateParams({ view: tab.view === 'calendar' ? undefined : tab.view })}
            className={cn(
              'rounded-full py-2 text-sm font-medium transition-colors',
              view === tab.view ? 'bg-background shadow-sm' : 'text-muted-foreground',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div id="history-panel" role="tabpanel" aria-labelledby={`history-tab-${view}`}>
        {view === 'calendar' ? (
          <HistoryCalendar month={month} today={today} onMonthChange={(next) => updateParams({ month: next })} />
        ) : (
          <HistoryList conceptTag={conceptTag} today={today} onConceptTagChange={(tag) => updateParams({ tag })} />
        )}
      </div>
    </main>
  )
}

export default HistoryPage
