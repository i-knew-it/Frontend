import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/utils/apiError'

interface ErrorRetryProps {
  error: unknown
  onRetry: () => void
}

// 데이터를 못 받았을 때의 오류 안내 (서버 문구 + 다시 시도 버튼)
const ErrorRetry = ({ error, onRetry }: ErrorRetryProps) => {
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">{getApiErrorMessage(error)}</p>
      <Button type="button" variant="outline" className="w-fit" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  )
}

export default ErrorRetry
