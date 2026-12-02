import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { submitAnswer } from '@/api/answer'
import FormError from '@/components/auth/FormError'
import Spinner from '@/components/common/Spinner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/stores/authStore'
import type { SubmittedAnswerState } from '@/types/answer'
import { getApiErrorMessage } from '@/utils/apiError'

// 백엔드와 같은 기준: 앞뒤 공백을 뺀 10자 이상(R-11), 원문 500자 이하
const MIN_ANSWER_LENGTH = 10
const MAX_ANSWER_LENGTH = 500

interface AnswerFormProps {
  questionId: string
}

// 답변 입력 영역
// 쓰는 쪽에서 key={question.id}로 넘겨서, 질문이 바뀌면 입력 내용이 새로 시작되게 함
const AnswerForm = ({ questionId }: AnswerFormProps) => {
  const navigate = useNavigate()
  const userId = useAuthStore((state) => state.user?.id)
  const [answer, setAnswer] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const { mutate, isPending } = useMutation({
    mutationFn: submitAnswer,
    onSuccess: ({ answerId }, { content }) => {
      // 사용자 정보가 없으면 내 답변 미리보기 없이 이동 (피드백 화면에서 안 보일 뿐 동작에는 문제없음)
      const state: SubmittedAnswerState | undefined = userId ? { content, userId } : undefined
      navigate(`/answers/${answerId}`, { state })
    },
    // 10자 미만, 오늘 이미 제출 등은 서버 문구를 그대로 보여줌
    onError: (error) => setMessage(getApiErrorMessage(error)),
  })

  const trimmedLength = answer.trim().length

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isPending) return
    if (trimmedLength < MIN_ANSWER_LENGTH) {
      setMessage(`답변을 ${MIN_ANSWER_LENGTH}자 이상 적어 주세요.`)
      return
    }
    setMessage(null)
    mutate({ questionId, content: answer.trim() })
  }

  return (
    <form className="mt-8 flex flex-1 flex-col" onSubmit={handleSubmit} noValidate>
      <div className="grid flex-1 content-start gap-2">
        <Label htmlFor="answer">내 답변</Label>
        <textarea
          id="answer"
          value={answer}
          maxLength={MAX_ANSWER_LENGTH}
          disabled={isPending}
          onChange={(e) => {
            setMessage(null)
            setAnswer(e.target.value)
          }}
          placeholder="면접에서 대답하듯 내 말로 설명해 보세요."
          className="min-h-48 w-full resize-y rounded-2xl border border-input bg-input/30 px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60 md:text-sm"
        />
        <p className="text-right text-xs text-muted-foreground">
          {trimmedLength < MIN_ANSWER_LENGTH && `최소 ${MIN_ANSWER_LENGTH}자 · `}
          {answer.length}/{MAX_ANSWER_LENGTH}
        </p>
      </div>

      <div className="sticky bottom-0 -mx-6 grid gap-3 bg-background px-6 pt-4 pb-6">
        <FormError message={message} />
        {/* 화면 낭독기용 진행 안내 (스피너는 낭독기에서 숨김). 항상 있어야 내용이 바뀔 때 읽어 줌 */}
        <p role="status" className="sr-only">
          {isPending ? '답변을 제출하고 있어요.' : ''}
        </p>
        <Button type="submit" size="lg" className="w-full" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner />
              제출 중…
            </>
          ) : (
            '제출하기'
          )}
        </Button>
      </div>
    </form>
  )
}

export default AnswerForm
