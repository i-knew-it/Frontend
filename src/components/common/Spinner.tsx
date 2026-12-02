import { cn } from 'cn'

// 처리 중 표시용 작은 원형 로딩
const Spinner = ({ className }: { className?: string }) => {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent', className)}
    />
  )
}

export default Spinner
