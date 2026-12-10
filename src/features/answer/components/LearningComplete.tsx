import { Link } from 'react-router-dom'
import FormError from '@/components/common/FormError'
import Spinner from '@/components/common/Spinner'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from 'cn'
import { useCompleteLearning } from '@/features/answer/hooks/useAnswerFeedback'
import { getApiErrorMessage } from '@/utils/apiError'

interface LearningCompleteProps {
  answerId: string
  // 서버가 알려 주는 "이미 완료했는지" (새로고침해도 유지됨)
  learningCompleted: boolean
}

// 피드백을 다 본 뒤 학습 완료 (연속 학습에 반영됨)
// 완료 직후에는 서버가 돌려준 최신 연속 학습 일수도 함께 보여 줌 (새로 들어오면 일수 없이 완료 안내만)
const LearningComplete = ({ answerId, learningCompleted }: LearningCompleteProps) => {
  const { mutate, isPending, error, data } = useCompleteLearning(answerId)

  if (learningCompleted) {
    return (
      <div className="grid gap-1">
        <p className="font-medium">오늘 학습을 마쳤어요</p>
        {data && (
          <p className="text-muted-foreground">
            {data.streak.current}일 연속으로 학습 중이에요. (최장 {data.streak.longest}일)
          </p>
        )}
        {/* 학습을 완료하면 서버가 AI로 학습 노트를 만들기 시작함 */}
        <Link
          to={`/notes/${encodeURIComponent(answerId)}`}
          className={cn(buttonVariants({ variant: 'outline' }), 'mt-2 w-fit')}
        >
          학습 노트 보기
        </Link>
      </div>
    )
  }

  return (
    <div className="grid gap-2">
      <p className="text-muted-foreground">피드백을 다 확인했다면 오늘 학습을 마칠 수 있어요.</p>
      <FormError message={error ? getApiErrorMessage(error) : null} />
      {/* 화면 낭독기용 진행 안내 (스피너는 낭독기에서 숨김) */}
      <p role="status" className="sr-only">
        {isPending ? '학습 완료를 처리하고 있어요.' : ''}
      </p>
      <Button type="button" className="w-fit" disabled={isPending} onClick={() => mutate()}>
        {isPending ? (
          <>
            <Spinner />
            처리 중…
          </>
        ) : (
          '학습 완료'
        )}
      </Button>
    </div>
  )
}

export default LearningComplete
