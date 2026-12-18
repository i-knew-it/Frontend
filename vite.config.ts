import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // 백엔드 CORS 허용 주소, 소셜 로그인·비밀번호 재설정 링크가 3000 기준
    port: 3000,
    // 3000이 사용 중이면 다른 포트로 넘어가지 않고 에러를 냄 (다른 포트면 CORS에 막힘)
    strictPort: true,
    // 운영(Vercel)과 같은 방식으로 /api 요청을 백엔드로 넘김
    // 브라우저는 localhost:3000에만 요청하므로 쿠키가 같은 사이트로 오감
    proxy: {
      '/api': {
        target: 'http://localhost:8081',
        changeOrigin: true,
        // /api/auth/login → 백엔드에는 /auth/login으로 전달
        rewrite: (path) => path.replace(/^\/api/, ''),
        // 백엔드 쿠키가 Path=/auth로 오면 브라우저 기준 경로(/api/auth)로 바꿔줌
        // 백엔드가 Path=/api/auth로 바꾼 뒤에는 바꿀 게 없어서 그대로 통과
        cookiePathRewrite: { '/auth': '/api/auth' },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
