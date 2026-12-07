import FormError from '@/features/auth/components/FormError'
import Spinner from '@/components/common/Spinner'
import { Button } from '@/components/ui/button'
import { useRetryFeedback } from '@/features/answer/hooks/useAnswerFeedback'
import { getApiErrorMessage } from '@/utils/apiError'

interface FeedbackFailedProps {
  answerId: string
  // 서버가 알려 준 실패 이유 (없으면 일반 안내만 보임)
  reason?: string | null
}

// AI 분석 실패 안내 + 다시 시도 (답변은 서버에 그대로 남아 있음)
// 횟수 제한은 서버가 정함. 화면에서는 따로 막지 않고, 서버가 거절하면(409) 그 문구를 그대로 보여 줌
const FeedbackFailed = ({ answerId, reason }: FeedbackFailedProps) => {
  const { mutate, isPending, error } = useRetryFeedback(answerId)

  return (
    <div className="grid gap-2">
      <p className="font-medium">분석에 실패했어요. 다시 시도할까요?</p>
      {reason && <p>{reason}</p>}
      <p className="text-muted-foreground">답변은 저장되어 있어요. 같은 답변으로 다시 분석해요.</p>
      <FormError message={error ? getApiErrorMessage(error) : null} />
      {/* 화면 낭독기용 진행 안내 (스피너는 낭독기에서 숨김) */}
      <p role="status" className="sr-only">
        {isPending ? '다시 분석을 요청하고 있어요.' : ''}
      </p>
      <Button type="button" className="mt-1 w-fit" disabled={isPending} onClick={() => mutate()}>
        {isPending ? (
          <>
            <Spinner />
            요청 중…
          </>
        ) : (
          '다시 시도'
        )}
      </Button>
    </div>
  )
}

export default FeedbackFailed
