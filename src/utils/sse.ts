// 스트리밍(SSE)으로 들어오는 글을 줄 단위로 읽어서, "data:" 줄의 내용만 넘겨 주는 읽기 도구
// 받은 조각이 줄 중간에서 끊겨 와도 다음 조각과 이어 붙여서 처리함
export const createSseParser = (onData: (data: string) => void) => {
  let buffer = ''

  const handleLine = (line: string) => {
    if (line.startsWith('data:')) onData(line.slice(5).trimStart())
  }

  return {
    push: (chunk: string) => {
      buffer += chunk
      const lines = buffer.split(/\r?\n/)
      // 마지막 조각은 아직 줄이 끝나지 않았을 수 있어 남겨 둠
      buffer = lines.pop() ?? ''
      lines.forEach(handleLine)
    },
    // 스트림이 끝났을 때 남아 있는 마지막 줄 처리
    flush: () => {
      handleLine(buffer)
      buffer = ''
    },
  }
}
