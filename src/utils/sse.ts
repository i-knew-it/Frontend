export interface SseMessage {
  // event: 줄의 이름 (없으면 'message')
  event: string
  // data: 줄의 내용 (여러 줄이면 줄바꿈으로 이음)
  data: string
}

// 스트리밍(SSE)으로 들어오는 글을 읽어서, 이벤트(event:와 data:가 모여 빈 줄로 끝나는 한 덩어리) 단위로 넘겨 주는 읽기 도구
// 받은 조각이 줄 중간에서 끊겨 와도 다음 조각과 이어 붙여서 처리함
export const createSseParser = (onMessage: (message: SseMessage) => void) => {
  let buffer = ''
  let event = ''
  let dataLines: string[] = []

  // 모인 줄을 이벤트 하나로 내보냄
  const dispatch = () => {
    if (dataLines.length > 0) onMessage({ event: event || 'message', data: dataLines.join('\n') })
    event = ''
    dataLines = []
  }

  const handleLine = (line: string) => {
    if (line === '') return dispatch() // 빈 줄은 이벤트의 끝
    if (line.startsWith(':')) return // 주석 줄
    const colon = line.indexOf(':')
    const field = colon === -1 ? line : line.slice(0, colon)
    let value = colon === -1 ? '' : line.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1) // 콜론 뒤 공백은 있어도 되고 없어도 됨
    if (field === 'event') event = value
    else if (field === 'data') dataLines.push(value)
  }

  return {
    push: (chunk: string) => {
      buffer += chunk
      const lines = buffer.split(/\r?\n/)
      // 마지막 조각은 아직 줄이 끝나지 않았을 수 있어 남겨 둠
      buffer = lines.pop() ?? ''
      lines.forEach(handleLine)
    },
    // 스트림이 끝났을 때 남아 있는 마지막 줄과 이벤트 처리
    flush: () => {
      if (buffer) handleLine(buffer)
      buffer = ''
      dispatch()
    },
  }
}
