import type { ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface FormFieldProps extends ComponentProps<'input'> {
  id: string
  label: string
  // 입력 규칙 안내 (에러가 없을 때만 보임)
  description?: string
  error?: string
}

// 라벨 + 입력창 + 안내/에러 문구 묶음
// react-hook-form의 register() 결과를 그대로 넘겨 쓰면 됨
const FormField = ({ id, label, description, error, ...inputProps }: FormFieldProps) => {
  const messageId = `${id}-message`
  const message = error ?? description

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        {...inputProps}
      />
      {message && (
        <p
          id={messageId}
          className={error ? 'text-sm text-destructive' : 'text-xs text-muted-foreground'}
        >
          {message}
        </p>
      )}
    </div>
  )
}

export default FormField
