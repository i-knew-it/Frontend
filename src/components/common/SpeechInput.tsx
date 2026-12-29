import { Mic01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import type { useSpeechInput } from '@/hooks/useSpeechInput'
import { cn } from '@/lib/utils'

type SpeechInput = ReturnType<typeof useSpeechInput>

interface SpeechInputButtonProps {
  speech: SpeechInput
  disabled?: boolean
  onClick?: () => void
}

// 음성 입력 시작·멈춤 버튼 (답변 입력칸, 채팅 입력칸 공통). 지원하지 않는 브라우저에서는 보이지 않음
export const SpeechInputButton = ({ speech, disabled, onClick }: SpeechInputButtonProps) => {
  if (!speech.isSupported) return null

  return (
    <Button
      type="button"
      variant="outline"
      size={speech.isActive ? 'lg' : 'icon-lg'}
      disabled={disabled}
      aria-label={speech.isActive ? undefined : '음성으로 입력'}
      className={cn(speech.isActive && 'border-destructive/40 text-destructive hover:text-destructive')}
      onClick={() => {
        onClick?.()
        speech.toggle()
      }}
    >
      <HugeiconsIcon
        icon={Mic01Icon}
        className={cn('size-5', speech.isListening && 'motion-safe:animate-pulse')}
        aria-hidden="true"
      />
      {speech.isActive && '멈추기'}
    </Button>
  )
}

// 입력칸 아래 안내: 평소에는 음성이 어디로 가는지, 듣는 중에는 어떻게 쓰는지
export const SpeechInputHint = ({ speech }: { speech: SpeechInput }) => {
  if (!speech.isSupported) return null

  return (
    <p className="text-xs text-muted-foreground">
      {speech.isListening
        ? '듣고 있어요. 다 말하면 멈추기를 누르고, 틀린 글자는 고쳐서 보내 주세요.'
        : '마이크로 말한 음성은 글자로 바꾸기 위해 브라우저 회사(구글, 애플 등)의 서버로 보내질 수 있어요.'}
    </p>
  )
}
