import { useEffect, useRef, useState } from 'react'
import ChatBubble from '@/features/chat/components/ChatBubble'
import Spinner from '@/components/common/Spinner'
import ErrorRetry from '@/components/common/ErrorRetry'
import Markdown from '@/components/common/Markdown'
import { Button } from '@/components/ui/button'
import { CHAT_MESSAGE_LIMIT, CHAT_MESSAGE_MAX_LENGTH } from '@/features/chat/constants'
import { useChat } from '@/features/chat/hooks/useChat'
import { useChatContextStore } from '@/features/chat/chatContextStore'

// 모든 로그인 화면에서 언제든 열 수 있는 AI 채팅 (오른쪽 아래 동그란 버튼)
// 피드백 화면에서 열면 그 답변을 AI가 알고 있는 상태로 대화하고(5회), 그 외 화면에서는 자유롭게 대화함(하루 30회)
const FloatingChat = () => {
  const answerId = useChatContextStore((state) => state.answerId)
  const hasBottomInput = useChatContextStore((state) => state.hasBottomInput)
  const [open, setOpen] = useState(false)
  // 쓰던 글. 어느 답변에 대한 글인지 함께 두어서, 다른 답변 화면으로 가면 보이지 않게 함
  const [draft, setDraft] = useState<{ answerId: string | null; text: string }>({ answerId: null, text: '' })
  const openedRef = useRef(false)
  const openButtonRef = useRef<HTMLButtonElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  // 대화는 창을 닫아도 이어서 받아야 해서, 창이 아니라 이 컴포넌트가 들고 있음
  const { history, pending, error, needsCheck, isSending, send, verify } = useChat(answerId)
  const [isVerifying, setIsVerifying] = useState(false)
  const dialogRef = useRef<HTMLElement>(null)

  const messages = history.data?.messages ?? []
  const askedCount = messages.filter((message) => message.role === 'user').length
  const isFree = answerId === null
  // 답변 채팅은 질문 5회까지. 자유 채팅은 하루 횟수를 서버가 세므로 초과 응답을 받았을 때만 막음
  const limitReached = (!isFree && askedCount >= CHAT_MESSAGE_LIMIT) || !!error?.limitReached
  const remaining = Math.max(CHAT_MESSAGE_LIMIT - askedCount, 0)
  const input = draft.answerId === answerId ? draft.text : ''
  const setInput = (update: string | ((current: string) => string)) =>
    setDraft((old) => {
      const current = old.answerId === answerId ? old.text : ''
      return { answerId, text: typeof update === 'function' ? update(current) : update }
    })

  // 열리면 입력창(없으면 닫기 버튼)으로 포커스, 닫히면 열었던 버튼으로 포커스를 돌려줌, Esc로 닫기
  useEffect(() => {
    if (!open) {
      if (openedRef.current) openButtonRef.current?.focus()
      openedRef.current = false
      return
    }
    openedRef.current = true
    ;(textareaRef.current ?? closeButtonRef.current)?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        return
      }
      if (e.key !== 'Tab') return
      // 창이 열려 있는 동안 Tab이 뒤의 화면으로 빠져나가지 않고 창 안에서만 돌게 함
      const dialog = dialogRef.current
      if (!dialog) return
      // a[href]: AI 답변 속 링크도 키보드로 갈 수 있게 포함 (질문 횟수를 다 써서 입력창·버튼이 꺼져도 링크는 열 수 있어야 함)
      const focusable = [
        ...dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), textarea:not([disabled])'),
      ]
      if (focusable.length === 0) {
        e.preventDefault()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      if (!dialog.contains(active)) {
        e.preventDefault()
        first.focus()
      } else if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  // 새 말풍선이 생기거나 답이 이어서 오면 맨 아래로
  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [open, messages.length, pending?.reply, error])

  const close = () => setOpen(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const content = input.trim()
    if (!content || isSending || limitReached) return
    setInput('')
    const shouldRestore = await send(content)
    // 실패했으면 다시 보낼 수 있게 쓰던 글을 돌려 놓음 (그 사이 다른 답변 화면으로 옮겼다면 그 화면의 글은 건드리지 않음)
    if (shouldRestore) restoreDraft(answerId, content)
  }

  const restoreDraft = (target: string | null, content: string) =>
    setDraft((current) => (current.answerId === target ? { ...current, text: current.text || content } : current))

  // 저장 여부를 알 수 없던 말을 다시 확인함. 저장되지 않았다면 입력창에 돌려 놓음
  const handleVerify = async () => {
    setIsVerifying(true)
    const target = answerId
    const toRestore = await verify()
    setIsVerifying(false)
    if (toRestore) restoreDraft(target, toRestore)
  }

  return (
    <>
      {!open && (
        <div
          className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto flex w-full max-w-[430px] justify-end px-6 ${
            hasBottomInput ? 'pb-64' : 'pb-6'
          }`}
        >
          <Button
            ref={openButtonRef}
            type="button"
            aria-label="AI에게 질문하기"
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            className="pointer-events-auto size-14 rounded-full shadow-lg"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-6" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12Z" />
            </svg>
          </Button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] flex-col justify-end bg-foreground/30" onClick={close}>
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-title"
            className="flex h-[80svh] flex-col rounded-t-3xl bg-background shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between px-6 pt-5 pb-3">
              <h2 id="chat-title" className="text-base font-semibold">
                AI에게 질문하기
              </h2>
              <Button ref={closeButtonRef} type="button" variant="ghost" size="sm" onClick={close}>
                닫기
              </Button>
            </header>

            <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-6 pb-3">
              <>
                  {history.isPending && <p className="text-sm text-muted-foreground">대화를 불러오는 중…</p>}

                  {history.isError && <ErrorRetry error={history.error} onRetry={() => void history.refetch()} />}

                  {history.isSuccess && messages.length === 0 && !pending && (
                    <ChatBubble role="ai">
                      {isFree ? (
                        <p>공부하다 궁금한 점을 자유롭게 물어보세요. 오늘의 질문에 답한 뒤에는 피드백 화면에서 내 답변에 대해서도 물어볼 수 있어요.</p>
                      ) : (
                        <p>내 답변과 피드백에 대해 궁금한 점을 물어보세요. 예를 들어 "왜 틀렸어?", "이 개념 더 설명해 줘"처럼요.</p>
                      )}
                    </ChatBubble>
                  )}

                  {/* AI 답변만 마크다운으로 그림. 내가 쓴 말은 입력한 글자 그대로 보여 줌 (* 같은 기호가 서식으로 바뀌지 않게) */}
                  {messages.map((message) =>
                    message.role === 'user' ? (
                      <ChatBubble key={message.id} role="me" className="whitespace-pre-wrap">
                        {message.content}
                      </ChatBubble>
                    ) : (
                      <ChatBubble key={message.id} role="ai">
                        <Markdown>{message.content}</Markdown>
                      </ChatBubble>
                    ),
                  )}

                  {pending && (
                    <>
                      <ChatBubble role="me" className="whitespace-pre-wrap">
                        {pending.question}
                      </ChatBubble>
                      {/* 받는 중인 답변도 마크다운으로 그림 (덜 끝난 문법은 끝날 때까지 글자로 보임) */}
                      <ChatBubble role="ai">
                        {pending.reply ? (
                          <Markdown>{pending.reply}</Markdown>
                        ) : (
                          <span className="flex items-center gap-2 text-muted-foreground">
                            <Spinner />
                            답변을 쓰고 있어요
                          </span>
                        )}
                      </ChatBubble>
                    </>
                  )}

                  {/* 저장 여부를 확인하지 못한 말이 있으면 오류 문구가 없어도(다른 답변에서 돌아온 경우 등) 확인 버튼을 보여 줌 */}
                  {(error || needsCheck) && (
                    <ChatBubble role="ai">
                      <div className="grid gap-2">
                        <p role="alert" className="text-destructive">
                          {error?.message ?? '이전 질문이 저장됐는지 확인하지 못했어요. 확인한 뒤 다시 보내 주세요.'}
                        </p>
                        {needsCheck && (
                          <Button type="button" variant="outline" className="w-fit" disabled={isVerifying} onClick={() => void handleVerify()}>
                            {isVerifying ? '확인 중…' : '대화 다시 확인'}
                          </Button>
                        )}
                      </div>
                    </ChatBubble>
                  )}
              </>

              <div ref={bottomRef} />
            </div>

            <form className="grid gap-2 px-6 pt-3 pb-6" onSubmit={(e) => void handleSubmit(e)}>
                {/* 화면 낭독기용 진행 안내 (답이 한 글자씩 오는 동안 계속 읽지 않도록 이 문장만 알려 줌) */}
                <p role="status" className="sr-only">
                  {isSending ? 'AI가 답변을 쓰고 있어요.' : ''}
                </p>
                <label htmlFor="chat-input" className="sr-only">
                  AI에게 물어볼 내용
                </label>
                <textarea
                  id="chat-input"
                  ref={textareaRef}
                  value={input}
                  rows={2}
                  maxLength={CHAT_MESSAGE_MAX_LENGTH}
                  disabled={limitReached}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={limitReached ? (isFree ? '오늘 채팅 횟수를 모두 사용했어요' : '최대 대화 횟수에 도달했어요') : '궁금한 점을 물어보세요.'}
                  className="w-full resize-none rounded-2xl border border-input bg-input/30 px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60 md:text-sm"
                />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    {limitReached
                      ? isFree
                        ? '오늘 채팅 횟수를 모두 사용했어요'
                        : '최대 대화 횟수에 도달했어요'
                      : isFree
                        ? '하루 30회까지 물어볼 수 있어요'
                        : `남은 질문 ${remaining}회`}
                  </p>
                  <Button type="submit" size="lg" disabled={isSending || limitReached || needsCheck || input.trim().length === 0}>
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
            </form>
          </section>
        </div>
      )}
    </>
  )
}

export default FloatingChat
