import { create } from 'zustand'

interface ChatContextState {
  // 지금 화면이 보여 주고 있는 답변의 ID. 있으면 플로팅 채팅이 그 답변을 맥락으로 대화함
  // AI 피드백이 완료된 답변만 대화할 수 있어서(서버 규칙), 그 전이나 답변과 관계없는 화면이면 null
  answerId: string | null
  // 화면 아래에 입력창(답변 입력)이 떠 있는지. 있으면 채팅 버튼이 입력창을 가리지 않게 위로 올림
  hasBottomInput: boolean
  setAnswerId: (answerId: string | null) => void
  setHasBottomInput: (hasBottomInput: boolean) => void
}

export const useChatContextStore = create<ChatContextState>()((set) => ({
  answerId: null,
  hasBottomInput: false,
  setAnswerId: (answerId) => set({ answerId }),
  setHasBottomInput: (hasBottomInput) => set({ hasBottomInput }),
}))
