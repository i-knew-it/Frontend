import { Link } from 'react-router-dom'
import AnswerForm from '@/components/question/AnswerForm'
import QuestionError from '@/components/question/QuestionError'
import QuestionMeta from '@/components/question/QuestionMeta'
import { useTodayQuestion } from '@/hooks/useTodayQuestion'
import { formatDate } from '@/utils/date'

// 오늘의 질문 화면 (기본 틀)
const TodayQuestionPage = () => {
  const { data: question, isPending, isError, error, refetch } = useTodayQuestion()

  return (
    <main className="flex min-h-svh flex-col px-6 pt-6">
      <Link to="/home" className="mb-6 w-fit text-sm text-muted-foreground">
        ← 홈
      </Link>

      {isPending && <p className="text-sm text-muted-foreground">질문을 불러오는 중…</p>}

      {isError && <QuestionError error={error} onRetry={() => void refetch()} />}

      {question && (
        <>
          <p className="mb-3 text-sm text-muted-foreground">{formatDate(question.assignedDate)}</p>
          <QuestionMeta conceptTag={question.conceptTag} difficulty={question.difficulty} />
          <h1 className="mt-4 text-xl leading-relaxed font-semibold">{question.content}</h1>
          {/* 질문이 바뀌면(다음 날) 쓰던 답변이 새 질문 아래 남지 않도록 질문 ID로 새로 그림 */}
          <AnswerForm key={question.id} questionId={question.id} />
        </>
      )}
    </main>
  )
}

export default TodayQuestionPage
