import type { Judgment } from '@/features/answer/types'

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
