import FormError from '@/components/common/FormError'
import { SpeechInputButton, SpeechInputHint } from '@/components/common/SpeechInput'
import Spinner from '@/components/common/Spinner'
import { Button } from '@/components/ui/button'
import { CHAT_MESSAGE_MAX_LENGTH } from '@/features/chat/constants'
import { useSpeechInput } from '@/hooks/useSpeechInput'

interface ChatInputFormProps {
  textareaRef: React.Ref<HTMLTextAreaElement>
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  isSending: boolean
  // 저장 여부를 확인하지 못한 이전 질문이 있음
  needsCheck: boolean
  limitReached: boolean
  // 답변과 상관없는 자유 채팅인지 (횟수 안내 문구가 다름)
  isFree: boolean
  remaining: number
}

// 채팅창 아래 입력칸. 창이 열려 있을 때만 그려져서, 창을 닫으면 음성 입력도 함께 꺼짐
// 쓰는 쪽에서 답변별 key를 넘겨서, 다른 답변으로 옮겨도 듣던 말이 그쪽에 적히지 않게 함
const ChatInputForm = ({
  textareaRef,
  value,
  onChange,
  onSubmit,
  isSending,
  needsCheck,
  limitReached,
  isFree,
  remaining,
}: ChatInputFormProps) => {
  const speech = useSpeechInput({ value, onChange, maxLength: CHAT_MESSAGE_MAX_LENGTH })
  const limitMessage = isFree ? '오늘 채팅 횟수를 모두 사용했어요' : '최대 대화 횟수에 도달했어요'

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    // 보낸 뒤에 늦게 인식된 말이 빈 입력칸에 다시 적히지 않게 마이크부터 끔
    speech.cancel()
    onSubmit()
  }

  return (
    <form className="grid gap-2 px-6 pt-3 pb-6" onSubmit={handleSubmit}>
      <FormError id="chat-speech-error" message={speech.error} />
      {/* 화면 낭독기용 진행 안내 (답이 한 글자씩 오는 동안 계속 읽지 않도록 이 문장만 알려 줌) */}
      <p role="status" className="sr-only">
        {isSending ? 'AI가 답변을 쓰고 있어요.' : speech.isListening ? '듣고 있어요. 말씀해 주세요.' : ''}
      </p>
      <label htmlFor="chat-input" className="sr-only">
        AI에게 물어볼 내용
      </label>
      <textarea
        id="chat-input"
        ref={textareaRef}
        value={value}
        rows={2}
        maxLength={CHAT_MESSAGE_MAX_LENGTH}
        disabled={limitReached}
        aria-describedby={speech.error ? 'chat-speech-error' : undefined}
        onChange={(e) => {
          // 직접 고치기 시작하면 듣기를 멈춤 (인식 결과가 고친 내용을 덮어쓰지 않게)
          speech.cancel()
          onChange(e.target.value)
        }}
        placeholder={limitReached ? limitMessage : '궁금한 점을 물어보세요.'}
        className="w-full resize-none rounded-2xl border border-input bg-input/30 px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60 md:text-sm"
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {limitReached ? limitMessage : isFree ? '하루 30회까지 물어볼 수 있어요' : `남은 질문 ${remaining}회`}
        </p>
        <div className="flex items-center gap-2">
          {/* 보내는 중이거나 저장 확인 전에는 실패한 질문이 입력칸으로 되돌아올 수 있어서, 말한 내용이 덮어쓰지 않게 막음 */}
          <SpeechInputButton speech={speech} disabled={isSending || needsCheck || limitReached} />
          <Button type="submit" size="lg" disabled={isSending || limitReached || needsCheck || value.trim().length === 0}>
            {isSending ? (
              <>
                <Spinner />
                답변 중…
              </>
            ) : (
              '보내기'
            )}
          </Button>
        </div>
      </div>
      {!limitReached && <SpeechInputHint speech={speech} />}
    </form>
  )
}

export default ChatInputForm
