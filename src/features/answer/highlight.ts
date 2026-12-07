import type { FeedbackItem } from '@/features/answer/types'

// 답변 원문을 "그냥 글자"와 "하이라이트할 글자" 조각으로 나눈 것
export interface AnswerSegment {
  text: string
  // 하이라이트할 조각이면 해당 피드백 항목
  item?: FeedbackItem
}

// 피드백 항목의 targetText가 답변의 어디에 있는지 찾아 조각으로 나눔
// - 같은 문장이 여러 번 나오면 아직 다른 항목이 쓰지 않은 첫 위치를 씀
// - 다른 항목과 겹치는 위치는 건너뜀 (먼저 온 항목 우선)
// - 답변에서 찾지 못한 항목(AI가 문장을 조금 바꿔 쓴 경우 등)은 하이라이트 없이 목록에만 나옴
export const splitAnswerByFeedback = (content: string, items: FeedbackItem[]): AnswerSegment[] => {
  const ranges: { start: number; end: number; item: FeedbackItem }[] = []

  for (const item of items) {
    const target = item.targetText?.trim()
    if (!target) continue

    let from = 0
    while (from <= content.length) {
      const start = content.indexOf(target, from)
      if (start === -1) break
      const end = start + target.length
      const overlaps = ranges.some((range) => start < range.end && range.start < end)
      if (!overlaps) {
        ranges.push({ start, end, item })
        break
      }
      from = start + 1
    }
  }

  ranges.sort((a, b) => a.start - b.start)

  const segments: AnswerSegment[] = []
  let cursor = 0
  for (const { start, end, item } of ranges) {
    if (cursor < start) segments.push({ text: content.slice(cursor, start) })
    segments.push({ text: content.slice(start, end), item })
    cursor = end
  }
  if (cursor < content.length) segments.push({ text: content.slice(cursor) })

  return segments
}
