import { Link, useLocation } from 'react-router-dom'
import Spinner from '@/components/common/Spinner'
import { buttonVariants } from '@/components/ui/button-variants'
import { useAuthStore } from '@/stores/authStore'
import type { SubmittedAnswerState } from '@/types/answer'
import { cn } from 'cn'

// 답변 제출 후 AI 피드백 화면 (/answers/:answerId)
// TODO: 백엔드 피드백 조회 API(GET /answers/:answerId/feedback)가 생기면
//       판정별 하이라이트 + 판정 이유, 분석 실패 시 다시 시도 버튼을 붙임
//       지금은 백엔드 AI 분석이 틀만 있어서 항상 "분석 중" 상태

// 이전 화면이 넘겨준 값이 정말 내 답변 모양인지 확인 (주소를 직접 입력해 들어오면 없음)
const isSubmittedAnswer = (state: unknown): state is SubmittedAnswerState =>
  typeof state === 'object' &&
  state !== null &&
  'content' in state &&
  typeof state.content === 'string' &&
  'userId' in state &&
  typeof state.userId === 'string'

const AnswerFeedbackPage = () => {
  const location = useLocation()
  const userId = useAuthStore((state) => state.user?.id)
  // 제출 화면에서 넘어온 경우에만 있음 (새로고침하면 사라짐)
  // 지금 로그인한 사람이 쓴 답변일 때만 보여줌
  const submitted: SubmittedAnswerState | null =
    isSubmittedAnswer(location.state) && location.state.userId === userId ? location.state : null

  return (
    <main className="flex min-h-svh flex-col px-6 pt-6 pb-6">
      <Link to="/home" className="mb-6 w-fit text-sm text-muted-foreground">
        ← 홈
      </Link>

      <section className="rounded-3xl bg-muted p-5" aria-live="polite">
        <div className="flex items-center gap-2 font-medium">
          <Spinner />
          AI가 답변을 분석하고 있어요
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          맞게 설명한 부분과 빠뜨린 부분을 정리하고 있어요. 잠시 후 다시 확인해 주세요.
        </p>
      </section>

      {submitted && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">내 답변</h2>
          <p className="rounded-2xl border border-border p-4 text-sm leading-relaxed whitespace-pre-wrap">
            {submitted.content}
          </p>
        </section>
      )}

      <Link to="/home" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'mt-auto w-full')}>
        홈으로
      </Link>
    </main>
  )
}

export default AnswerFeedbackPage
