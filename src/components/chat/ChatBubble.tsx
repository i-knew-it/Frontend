import type { ReactNode } from 'react'
import { cn } from 'cn'

interface ChatBubbleProps {
  // ai: 서비스(왼쪽), me: 내 말풍선(오른쪽)
  role: 'ai' | 'me'
  children: ReactNode
  className?: string
}

// 대화 말풍선 하나. 모양과 색은 여기 한 곳에서만 정함 (디자인이 정해지면 이 파일만 바꾸면 됨)
const ChatBubble = ({ role, children, className }: ChatBubbleProps) => {
  const isMe = role === 'me'

  return (
    <div className={cn('flex', isMe ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[88%] rounded-3xl px-4 py-3 text-sm leading-relaxed',
          isMe ? 'rounded-tr-md bg-primary text-primary-foreground' : 'rounded-tl-md bg-muted',
          className,
        )}
      >
        {children}
      </div>
    </div>
  )
}

export default ChatBubble
