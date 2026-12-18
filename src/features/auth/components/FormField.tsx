import type { ComponentProps, ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface FormFieldProps extends ComponentProps<'input'> {
  id: string
  label: string
  // 입력 규칙 안내 (에러가 없을 때만 보임)
  description?: string
  error?: string
  // 확인 결과 등 긍정 안내 (에러가 없을 때만 보임)
  success?: string
  // 입력창 오른쪽에 붙는 버튼 (예: 중복 확인)
  action?: ReactNode
}

// 라벨 + 입력창 + 안내/에러 문구 묶음
// react-hook-form의 register() 결과를 그대로 넘겨 쓰면 됨
const FormField = ({ id, label, description, error, success, action, ...inputProps }: FormFieldProps) => {
  const messageId = `${id}-message`
  const message = error ?? success ?? description

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className={action ? 'flex items-start gap-2' : undefined}>
        <Input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          {...inputProps}
        />
        {action}
      </div>
      {message && (
        <p
          id={messageId}
          // 확인 결과처럼 입력 뒤에 바뀌는 문구는 화면 낭독기가 알려 주도록 함
          aria-live={success && !error ? 'polite' : undefined}
          className={error ? 'text-sm text-destructive' : success ? 'text-sm text-foreground' : 'text-xs text-muted-foreground'}
        >
          {message}
        </p>
      )}
    </div>
  )
}

export default FormField
