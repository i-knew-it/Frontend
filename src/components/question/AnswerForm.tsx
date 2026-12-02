import { useState } from 'react'
import FormError from '@/components/auth/FormError'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

// 요구사항 R-11: 최소 10자 이상 입력해야 제출 가능
const MIN_ANSWER_LENGTH = 10

// 답변 입력 영역
// 쓰는 쪽에서 key={question.id}로 넘겨서, 질문이 바뀌면 입력 내용이 새로 시작되게 함
const AnswerForm = () => {
  const [answer, setAnswer] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const answerLength = answer.trim().length

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (answerLength < MIN_ANSWER_LENGTH) {
      setMessage(`답변을 ${MIN_ANSWER_LENGTH}자 이상 적어 주세요.`)
      return
    }
    // TODO: 백엔드 답변 제출 API(POST /answers)가 생기면 연결
    setMessage('답변 제출은 아직 준비 중이에요.')
  }

  return (
    <form className="mt-8 flex flex-1 flex-col" onSubmit={handleSubmit} noValidate>
      <div className="grid flex-1 content-start gap-2">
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
        <Button type="submit" size="lg" className="w-full">
          제출하기
        </Button>
      </div>
    </form>
  )
}

export default AnswerForm
