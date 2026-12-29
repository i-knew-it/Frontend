import { useState } from 'react'
import { Mic01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { submitAnswer } from '@/features/answer/api'
import { ANSWER_TEXTAREA_CLASS, MAX_ANSWER_LENGTH, MIN_ANSWER_LENGTH } from '@/features/answer/constants'
import FormError from '@/components/common/FormError'
import Spinner from '@/components/common/Spinner'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/features/auth/authStore'
import { TODAY_QUESTION_KEY } from '@/features/question/queryKeys'
import type { TodayQuestion } from '@/features/question/types'
import { useSpeechInput } from '@/hooks/useSpeechInput'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/utils/apiError'

interface AnswerFormProps {
  questionId: string
  // 이 질문이 배정된 날짜 (같은 질문이 다른 날 다시 나와도 섞이지 않게 맞춰 봄)
  assignedDate: string
  // 제출이 끝나면 내가 보낸 내용을 대화에 바로 보여 주기 위해 알려 줌
  onSubmitted: (answer: { answerId: string; content: string }) => void
}

// 제출할 때의 기준값. 제출하는 동안 화면의 값이 바뀌어도(자정이 지나는 등) 제출 때 기준으로 결과를 반영하려고 요청 변수에 담음
interface SubmitVariables {
  questionId: string
  assignedDate: string
  userId: string | undefined
  content: string
}

// 대화 화면 아래의 답변 입력창
// 쓰는 쪽에서 key={question.id}로 넘겨서, 질문이 바뀌면 입력 내용이 새로 시작되게 함
const AnswerForm = ({ questionId, assignedDate, onSubmitted }: AnswerFormProps) => {
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.id)
  const [answer, setAnswer] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const speech = useSpeechInput({ value: answer, onChange: setAnswer, maxLength: MAX_ANSWER_LENGTH })

  const { mutate, isPending } = useMutation({
    mutationFn: ({ questionId, content }: SubmitVariables) => submitAnswer({ questionId, content }),
    onSuccess: ({ answerId, feedbackStatus }, variables) => {
      // 서버에서 다시 받기 전에 먼저 "답변함"으로 바꿔서, 입력창이 사라지고 분석 중 말풍선이 바로 나오게 함
      // 제출한 계정의 질문 중, 방금 답변한 (같은 질문·같은 배정일) 아직 답변 전인 항목에만 적용
      queryClient.setQueriesData<TodayQuestion>({ queryKey: [...TODAY_QUESTION_KEY, variables.userId] }, (old) =>
        old && old.id === variables.questionId && old.assignedDate === variables.assignedDate && !old.answered
          ? { ...old, answered: true, answerId, feedbackStatus }
          : old,
      )
      onSubmitted({ answerId, content: variables.content })
      void queryClient.invalidateQueries({ queryKey: TODAY_QUESTION_KEY })
    },
    // 10자 미만, 오늘 이미 제출 등은 서버 문구를 그대로 보여줌
    onError: (error) => setMessage(getApiErrorMessage(error)),
  })

  const trimmedLength = answer.trim().length
  // 10자 미만이라 막힌 경우에만 입력값이 잘못된 것 (서버 오류는 입력값 문제가 아님)
  const isInvalid = !!message && trimmedLength < MIN_ANSWER_LENGTH
  const errorMessage = message ?? speech.error

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isPending) return
    // 제출한 뒤에 늦게 인식된 말이 입력칸을 바꾸지 않게 마이크부터 끔
    speech.cancel()
    if (trimmedLength < MIN_ANSWER_LENGTH) {
      setMessage(`답변을 ${MIN_ANSWER_LENGTH}자 이상 적어 주세요.`)
      return
    }
    setMessage(null)
    mutate({ questionId, assignedDate, userId, content: answer.trim() })
  }

  return (
    <form className="grid gap-2" onSubmit={handleSubmit} noValidate>
      <FormError id="answer-error" message={errorMessage} />
      {/* 화면 낭독기용 진행 안내 (스피너는 낭독기에서 숨김). 항상 있어야 내용이 바뀔 때 읽어 줌 */}
      <p role="status" className="sr-only">
        {isPending ? '답변을 제출하고 있어요.' : speech.isListening ? '듣고 있어요. 말씀해 주세요.' : ''}
      </p>
      <label htmlFor="answer" className="sr-only">
        내 답변
      </label>
      <textarea
        id="answer"
        value={answer}
        rows={4}
        maxLength={MAX_ANSWER_LENGTH}
        disabled={isPending}
        aria-invalid={isInvalid || undefined}
        aria-describedby={errorMessage ? 'answer-error' : undefined}
        onChange={(e) => {
          setMessage(null)
          // 직접 고치기 시작하면 듣기를 멈춤 (인식 결과가 고친 내용을 덮어쓰지 않게)
          speech.cancel()
          setAnswer(e.target.value)
        }}
        placeholder="면접에서 대답하듯 내 말로 설명해 보세요."
        className={ANSWER_TEXTAREA_CLASS}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {trimmedLength < MIN_ANSWER_LENGTH && `최소 ${MIN_ANSWER_LENGTH}자 · `}
          {answer.length}/{MAX_ANSWER_LENGTH}
        </p>
        <div className="flex items-center gap-2">
          {speech.isSupported && (
            <Button
              type="button"
              variant="outline"
              size={speech.isListening ? 'lg' : 'icon-lg'}
              disabled={isPending}
              aria-label={speech.isListening ? undefined : '음성으로 입력'}
              className={cn(speech.isListening && 'border-destructive/40 text-destructive hover:text-destructive')}
              onClick={() => {
                setMessage(null)
                speech.toggle()
              }}
            >
              <HugeiconsIcon
                icon={Mic01Icon}
                className={cn('size-5', speech.isListening && 'motion-safe:animate-pulse')}
                aria-hidden="true"
              />
              {speech.isListening && '멈추기'}
            </Button>
          )}
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? (
              <>
                <Spinner />
                보내는 중…
              </>
            ) : (
              '보내기'
            )}
          </Button>
        </div>
      </div>
      {speech.isSupported && (
        <p className="text-xs text-muted-foreground">
          {speech.isListening
            ? '듣고 있어요. 다 말하면 멈추기를 누르고, 틀린 글자는 고쳐서 보내 주세요.'
            : '마이크로 말한 음성은 글자로 바꾸기 위해 브라우저 회사(구글, 애플 등)의 서버로 보내질 수 있어요.'}
        </p>
      )}
    </form>
  )
}

export default AnswerForm
