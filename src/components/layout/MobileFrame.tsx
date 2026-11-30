import type { ReactNode } from 'react'

// 모바일 웹앱이라 데스크톱에서도 가운데에 휴대폰 폭으로 보여줌
// 실제 휴대폰은 화면 폭이 이보다 좁아서 그대로 꽉 참
const MobileFrame = ({ children }: { children: ReactNode }) => {
  return (
    <div className="min-h-svh bg-muted">
      <div className="mx-auto min-h-svh w-full max-w-[430px] bg-background sm:border-x sm:border-border">
        {children}
      </div>
    </div>
  )
}

export default MobileFrame
