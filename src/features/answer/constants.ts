import type { Judgment } from '@/features/answer/types'

// 백엔드와 같은 기준: 앞뒤 공백을 뺀 10자 이상(R-11), 원문 500자 이하
// 답변 제출과 수정이 같은 기준을 씀
export const MIN_ANSWER_LENGTH = 10
export const MAX_ANSWER_LENGTH = 500

// 답변 입력창 모양 (제출·수정 공통)
export const ANSWER_TEXTAREA_CLASS =
  'w-full resize-none rounded-2xl border border-input bg-input/30 px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60 md:text-sm'

// 판정 이름 (기능 명세서 F-04-2 표현 그대로)
export const JUDGMENT_LABELS: Record<Judgment, string> = {
  CORRECT: '맞게 설명함',
  MISSING: '빠뜨림',
  WRONG: '개념 오류',
  UNCERTAIN: '판단 보류',
}

// 피드백 목록에 보여 줄 판정 순서
export const JUDGMENT_ORDER: Judgment[] = ['CORRECT', 'MISSING', 'WRONG', 'UNCERTAIN']

// 판정별 색상
// - highlight: 내 답변 안에서 해당 부분 배경
// - badge: 판정 이름표
export const JUDGMENT_STYLES: Record<Judgment, { highlight: string; badge: string }> = {
  CORRECT: {
    highlight: 'bg-emerald-100 text-emerald-950',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  MISSING: {
    highlight: 'bg-amber-100 text-amber-950',
    badge: 'bg-amber-100 text-amber-800',
  },
  WRONG: {
    highlight: 'bg-rose-100 text-rose-950',
    badge: 'bg-rose-100 text-rose-800',
  },
  UNCERTAIN: {
    highlight: 'bg-zinc-200 text-zinc-900',
    badge: 'bg-zinc-200 text-zinc-700',
  },
}
