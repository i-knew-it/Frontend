import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

interface ConfirmActionProps {
  // 처음 보이는 버튼 문구 (예: "그룹 나가기")
  label: string
  // 한 번 누른 뒤 보이는 확인 문구
  question: ReactNode
  // 확인 버튼 문구 (예: "나가기")
  confirmLabel: string
  busyLabel: string
  busy: boolean
  // 성공 여부를 돌려주면, 성공했을 때 확인 상자를 닫음 (실패하면 열어 둬서 다시 시도할 수 있게)
  onConfirm: () => Promise<boolean>
  size?: 'sm' | 'default'
}

// 되돌릴 수 없는 작업은 한 번 더 묻고 실행 (브라우저 confirm 창 대신 화면 안에서 물음)
const ConfirmAction = ({ label, question, confirmLabel, busyLabel, busy, onConfirm, size = 'default' }: ConfirmActionProps) => {
  const [asking, setAsking] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  // 누른 버튼이 사라지면 포커스가 페이지 맨 위로 떨어져서, 키보드·화면 낭독기 사용자가 질문을 놓침
  // → 질문이 열리면 [취소]로(실수로 Enter를 눌러도 안전), 취소하면 원래 버튼으로 포커스를 옮김
  const returnFocus = useRef(false)

  useEffect(() => {
    if (asking) {
      cancelRef.current?.focus()
    } else if (returnFocus.current) {
      returnFocus.current = false
      triggerRef.current?.focus()
    }
  }, [asking])

  const close = () => {
    returnFocus.current = true
    setAsking(false)
  }

  // 성공한 뒤에도 상자가 열려 있으면 한 번 더 눌러 같은 작업이 또 실행됨 (예: 초대 코드가 연달아 바뀜)
  const confirm = async () => {
    if (await onConfirm()) close()
  }

  if (!asking) {
    return (
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        size={size}
        className="w-fit text-destructive"
        onClick={() => setAsking(true)}
      >
        {label}
      </Button>
    )
  }
  return (
    <div className="grid gap-2 rounded-2xl bg-destructive/5 p-3" role="group" aria-label={label}>
      <p className="text-sm">{question}</p>
      <div className="flex gap-2">
        <Button type="button" variant="destructive" size={size} disabled={busy} onClick={() => void confirm()}>
          {busy ? busyLabel : confirmLabel}
        </Button>
        <Button ref={cancelRef} type="button" variant="ghost" size={size} disabled={busy} onClick={close}>
          취소
        </Button>
      </div>
    </div>
  )
}

export default ConfirmAction
