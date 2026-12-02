import { useState } from 'react'
import { Link } from 'react-router-dom'
import FormError from '@/components/auth/FormError'
import QuestionError from '@/components/question/QuestionError'
import QuestionMeta from '@/components/question/QuestionMeta'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useTodayQuestion } from '@/hooks/useTodayQuestion'
import { formatDate } from '@/utils/date'

// 요구사항 R-11: 최소 10자 이상 입력해야 제출 가능
const MIN_ANSWER_LENGTH = 10

// 오늘의 질문 화면 (기본 틀)
const TodayQuestionPage = () => {
  const { data: question, isPending, isError, error, refetch } = useTodayQuestion()
  const [answer, setAnswer] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const answerLength = answer.trim().length

  const handleSubmit = () => {
    if (answerLength < MIN_ANSWER_LENGTH) {
      setMessage(`답변을 ${MIN_ANSWER_LENGTH}자 이상 적어 주세요.`)
      return
    }
    // TODO: 백엔드 답변 제출 API(POST /answers)가 생기면 연결
    setMessage('답변 제출은 아직 준비 중이에요.')
  }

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

          <div className="mt-8 grid flex-1 content-start gap-2">
            <Label htmlFor="answer">내 답변</Label>
            <textarea
              id="answer"
              value={answer}
              onChange={(e) => {
                setMessage(null)
                setAnswer(e.target.value)
              }}
              placeholder="면접에서 대답하듯 내 말로 설명해 보세요."
              className="min-h-48 w-full resize-y rounded-2xl border border-input bg-input/30 px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm"
            />
            <p className="text-right text-xs text-muted-foreground">
              {answerLength}자 {answerLength < MIN_ANSWER_LENGTH && `(최소 ${MIN_ANSWER_LENGTH}자)`}
            </p>
          </div>

          <div className="sticky bottom-0 -mx-6 grid gap-3 bg-background px-6 pt-4 pb-6">
            <FormError message={message} />
            <Button type="button" size="lg" className="w-full" onClick={handleSubmit}>
              제출하기
            </Button>
          </div>
        </>
      )}
    </main>
  )
}

export default TodayQuestionPage
