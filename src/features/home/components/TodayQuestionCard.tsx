import { Link } from 'react-router-dom'
import QuestionError from '@/components/common/QuestionError'
import QuestionMeta from '@/features/question/components/QuestionMeta'
import { buttonVariants } from '@/components/ui/button-variants'
import { useTodayQuestion } from '@/features/question/hooks/useTodayQuestion'
import { cn } from 'cn'

// 홈의 오늘의 질문 카드
const TodayQuestionCard = () => {
  const { data: question, isPending, isError, error, refetch } = useTodayQuestion()

  return (
    <section className="rounded-3xl border border-border p-5" aria-labelledby="today-question-title">
      <h2 id="today-question-title" className="mb-4 text-sm font-medium text-muted-foreground">
        오늘의 질문
      </h2>

      {isPending && (
        <div className="grid gap-3" aria-label="불러오는 중">
          <div className="h-5 w-24 animate-pulse rounded-full bg-muted" />
          <div className="h-5 w-full animate-pulse rounded-full bg-muted" />
          <div className="h-5 w-2/3 animate-pulse rounded-full bg-muted" />
        </div>
      )}

      {isError && <QuestionError error={error} onRetry={() => void refetch()} />}

      {question && (
        <div className="grid gap-4">
          <QuestionMeta conceptTag={question.conceptTag} difficulty={question.difficulty} />
          <p className="line-clamp-3 text-lg leading-relaxed font-medium">{question.content}</p>
          {/* 오늘 이미 답변했으면 같은 대화 화면에서 피드백을 이어서 봄 */}
          <Link
            to="/question"
            className={cn(buttonVariants({ variant: question.answered ? 'outline' : 'default', size: 'lg' }), 'w-full')}
          >
            {question.answered ? '피드백 보기' : '답변하러 가기'}
          </Link>
        </div>
      )}
    </section>
  )
}

export default TodayQuestionCard
