import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/utils/apiError'

interface QuestionErrorProps {
  error: unknown
  onRetry: () => void
}

// 오늘의 질문을 못 받았을 때 (서버 문구 + 다시 시도)
const QuestionError = ({ error, onRetry }: QuestionErrorProps) => {
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">{getApiErrorMessage(error)}</p>
      <Button type="button" variant="outline" className="w-fit" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  )
}

export default QuestionError
