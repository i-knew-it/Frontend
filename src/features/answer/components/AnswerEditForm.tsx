import { useState } from 'react'
import FormError from '@/components/common/FormError'
import { SpeechInputButton, SpeechInputHint } from '@/components/common/SpeechInput'
import Spinner from '@/components/common/Spinner'
import { Button } from '@/components/ui/button'
import { ANSWER_TEXTAREA_CLASS, MAX_ANSWER_LENGTH, MIN_ANSWER_LENGTH } from '@/features/answer/constants'
import { useEditAnswer } from '@/features/answer/hooks/useAnswerFeedback'
import { useSpeechInput } from '@/hooks/useSpeechInput'
import { getApiErrorMessage } from '@/utils/apiError'

interface AnswerEditFormProps {
  answerId: string
  // 지금 저장된 답변 (입력창의 처음 값)
  initialContent: string
  // 수정을 마치거나 취소하면 닫기 위해 알려 줌
  onClose: () => void
}

// 이미 낸 답변을 고치는 입력창 (학습을 완료하기 전까지만)
// 고치면 AI 분석이 처음부터 다시 시작되고, 이 답변에 이어 온 AI 채팅은 지워짐
const AnswerEditForm = ({ answerId, initialContent, onClose }: AnswerEditFormProps) => {
  const [answer, setAnswer] = useState(initialContent)
  const [message, setMessage] = useState<string | null>(null)
  const speech = useSpeechInput({ value: answer, onChange: setAnswer, maxLength: MAX_ANSWER_LENGTH })
  const { mutate, isPending } = useEditAnswer(answerId)

  const trimmed = answer.trim()
  // 10자 미만이라 막힌 경우에만 입력값이 잘못된 것 (서버 오류는 입력값 문제가 아님)
  const isInvalid = !!message && trimmed.length < MIN_ANSWER_LENGTH
  const errorMessage = message ?? speech.error

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isPending) return
    // 제출한 뒤에 늦게 인식된 말이 입력칸을 바꾸지 않게 마이크부터 끔
    speech.cancel()
    if (trimmed.length < MIN_ANSWER_LENGTH) {
      setMessage(`답변을 ${MIN_ANSWER_LENGTH}자 이상 적어 주세요.`)
      return
    }
    // 바꾼 게 없으면 AI 분석을 다시 돌릴 이유가 없으니 그냥 닫음
    if (trimmed === initialContent.trim()) {
      onClose()
      return
    }
    setMessage(null)
    mutate(trimmed, {
      onSuccess: onClose,
      // 10자 미만, 이미 학습 완료 등은 서버 문구를 그대로 보여줌
      onError: (error) => setMessage(getApiErrorMessage(error)),
    })
  }

  return (
    <form className="grid gap-2" onSubmit={handleSubmit} noValidate>
      <FormError id="answer-edit-error" message={errorMessage} />
      <p role="status" className="sr-only">
        {isPending ? '답변을 수정하고 있어요.' : speech.isListening ? '듣고 있어요. 말씀해 주세요.' : ''}
      </p>
      <label htmlFor="answer-edit" className="sr-only">
        답변 수정
      </label>
      <textarea
        id="answer-edit"
        value={answer}
        rows={4}
        maxLength={MAX_ANSWER_LENGTH}
        disabled={isPending}
        autoFocus
        aria-invalid={isInvalid || undefined}
        aria-describedby={errorMessage ? 'answer-edit-error' : undefined}
        onChange={(e) => {
          setMessage(null)
          // 직접 고치기 시작하면 듣기를 멈춤 (인식 결과가 고친 내용을 덮어쓰지 않게)
          speech.cancel()
          setAnswer(e.target.value)
        }}
        className={ANSWER_TEXTAREA_CLASS}
      />
      <p className="text-xs text-muted-foreground">고치면 AI가 답변을 처음부터 다시 분석하고, 이전 AI 채팅은 지워져요.</p>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {trimmed.length < MIN_ANSWER_LENGTH && `최소 ${MIN_ANSWER_LENGTH}자 · `}
          {answer.length}/{MAX_ANSWER_LENGTH}
        </p>
        <div className="flex gap-2">
          <SpeechInputButton speech={speech} disabled={isPending} onClick={() => setMessage(null)} />
          <Button type="button" variant="outline" size="lg" disabled={isPending} onClick={onClose}>
            취소
          </Button>
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? (
              <>
                <Spinner />
                수정 중…
              </>
            ) : (
              '수정하기'
            )}
          </Button>
        </div>
      </div>
      <SpeechInputHint speech={speech} />
    </form>
  )
}

export default AnswerEditForm
