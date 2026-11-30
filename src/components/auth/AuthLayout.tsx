import type { ReactNode } from 'react'

interface AuthLayoutProps {
  title: string
  description: string
  children: ReactNode
}

// 로그인·회원가입 화면 공통 틀 (모바일 화면 기준, 넓은 화면에서는 가운데 정렬)
const AuthLayout = ({ title, description, children }: AuthLayoutProps) => {
  return (
    <main className="flex min-h-svh items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="mb-2 text-sm font-medium text-muted-foreground">아는 줄 알았어</p>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        </div>
        {children}
      </div>
    </main>
  )
}

export default AuthLayout
