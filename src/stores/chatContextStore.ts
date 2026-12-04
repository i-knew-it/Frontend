import { create } from 'zustand'

interface ChatContextState {
  // 지금 화면이 보여 주고 있는 답변의 ID. 있으면 플로팅 채팅이 그 답변을 맥락으로 대화함
  // 답변과 관계없는 화면이면 null
  answerId: string | null
  setAnswerId: (answerId: string | null) => void
}

export const useChatContextStore = create<ChatContextState>()((set) => ({
  answerId: null,
  setAnswerId: (answerId) => set({ answerId }),
}))
