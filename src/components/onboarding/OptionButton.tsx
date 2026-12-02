import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'

interface OptionButtonProps extends Omit<ComponentProps<typeof Button>, 'variant'> {
  selected: boolean
}

// 눌러서 켜고 끄는 선택 버튼 (분야, 수준, 알림 여부)
// aria-pressed로 화면 낭독기에도 선택 상태를 알려줌
const OptionButton = ({ selected, className, ...props }: OptionButtonProps) => {
  return (
    <Button
      type="button"
      variant={selected ? 'default' : 'outline'}
      aria-pressed={selected}
      className={cn('h-10', className)}
      {...props}
    />
  )
}

export default OptionButton
