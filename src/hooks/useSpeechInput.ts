import { useCallback, useEffect, useRef, useState } from 'react'

// 브라우저 내장 음성 인식(Web Speech API) 중 여기서 쓰는 부분만 적은 타입
// 아직 표준으로 확정되지 않아 TypeScript 기본 타입에 생성자가 없음
interface SpeechResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>
}

interface SpeechRecognizer {
  lang: string
  continuous: boolean
  interimResults: boolean
  onstart: (() => void) | null
  onresult: ((event: SpeechResultEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognizerConstructor = new () => SpeechRecognizer

// Chrome·Edge·Safari는 webkit이 붙은 이름으로 제공하고, Firefox에는 없음
declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognizerConstructor
    webkitSpeechRecognition?: SpeechRecognizerConstructor
  }
}

const getRecognizerConstructor = () => window.SpeechRecognition ?? window.webkitSpeechRecognition

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': '마이크를 쓸 수 없어요. 브라우저 설정에서 이 사이트의 마이크 권한을 허용해 주세요.',
  'service-not-allowed': '이 브라우저에서는 음성 입력을 쓸 수 없어요. Chrome이나 Safari에서 열어 주세요.',
  'audio-capture': '마이크를 찾지 못했어요. 마이크가 연결되어 있는지 확인해 주세요.',
  'no-speech': '말소리가 들리지 않았어요. 다시 눌러 말해 주세요.',
  'language-not-supported': '이 브라우저는 한국어 음성 입력을 지원하지 않아요.',
  network: '음성 인식 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.',
}
const DEFAULT_ERROR_MESSAGE = '음성 입력 중 문제가 생겼어요. 다시 시도해 주세요.'

// 지금까지 들은 말을 한 문장으로 합침
const joinTranscripts = (results: SpeechResultEvent['results']) => {
  // Android Chrome은 "안녕" → "안녕 하세요"처럼 앞의 말을 포함한 결과를 새 항목으로 또 보내서, 그대로 합치면 말이 반복됨
  const isAndroid = /android/i.test(navigator.userAgent)
  const parts: string[] = []
  for (const result of Array.from(results)) {
    const text = result[0].transcript.trim()
    if (!text) continue
    if (isAndroid && parts.length > 0 && text.startsWith(parts[parts.length - 1])) parts.pop()
    parts.push(text)
  }
  return parts.join(' ')
}

interface UseSpeechInputOptions {
  // 입력칸의 현재 내용. 말한 내용은 이 뒤에 이어 붙음
  value: string
  onChange: (value: string) => void
  maxLength: number
}

// 말한 내용을 입력칸에 적어 주는 훅 (답변 입력칸, 채팅 입력칸 등에서 같이 쓸 수 있음)
export const useSpeechInput = ({ value, onChange, maxLength }: UseSpeechInputOptions) => {
  const recognizerRef = useRef<SpeechRecognizer | null>(null)
  // starting: 버튼을 눌렀지만 권한 허용 등을 기다리는 중 / listening: 실제로 듣는 중
  const [status, setStatus] = useState<'idle' | 'starting' | 'listening'>('idle')
  const [error, setError] = useState<string | null>(null)

  // 바로 끊음. 뒤늦게 도착한 결과가 입력칸을 덮어쓰지 않도록 연결도 함께 뗌
  const disconnect = useCallback(() => {
    const recognizer = recognizerRef.current
    if (!recognizer) return
    recognizerRef.current = null
    recognizer.onstart = null
    recognizer.onresult = null
    recognizer.onerror = null
    recognizer.onend = null
    recognizer.abort()
  }, [])

  // 화면을 떠나면 마이크도 끔
  useEffect(() => disconnect, [disconnect])

  // 직접 입력하거나 제출할 때처럼, 듣기를 그만두고 안내 문구도 지울 때 씀
  const cancel = () => {
    disconnect()
    setStatus('idle')
    setError(null)
  }

  const start = () => {
    const Recognizer = getRecognizerConstructor()
    if (!Recognizer) return

    const fullMessage = `${maxLength}자를 모두 채워서 더 적을 수 없어요.`
    if (value.length >= maxLength) {
      setError(fullMessage)
      return
    }
    setError(null)

    const recognizer = new Recognizer()
    recognizer.lang = 'ko-KR'
    recognizer.continuous = true // 잠깐 쉬어도 계속 들음
    recognizer.interimResults = true // 말하는 도중에도 글자를 보여 줌

    // 이미 적은 글 뒤에 한 칸 띄우고 이어 적음 (비어 있거나 공백·줄바꿈으로 끝나면 그대로)
    const prefix = value === '' || /\s$/.test(value) ? value : `${value} `

    // 권한을 허용하고 실제로 듣기 시작한 뒤에 "듣고 있어요"를 보여 줌
    recognizer.onstart = () => setStatus('listening')
    recognizer.onresult = (event) => {
      const transcript = joinTranscripts(event.results)
      // 잘못 들은 말을 브라우저가 취소하면 빈 결과가 옴 → 말하기 전 내용으로 되돌림
      const next = transcript ? prefix + transcript : value
      onChange(next.slice(0, maxLength))
      if (next.length >= maxLength) {
        disconnect()
        setStatus('idle')
        setError(fullMessage)
      }
    }
    recognizer.onerror = (event) => {
      if (event.error === 'aborted') return
      setError(ERROR_MESSAGES[event.error] ?? DEFAULT_ERROR_MESSAGE)
    }
    // 멈춤 버튼, 오랜 침묵, 오류 모두 마지막에 여기로 옴
    recognizer.onend = () => {
      recognizerRef.current = null
      setStatus('idle')
    }

    recognizerRef.current = recognizer
    setStatus('starting')
    try {
      recognizer.start()
    } catch {
      disconnect()
      setStatus('idle')
      setError(DEFAULT_ERROR_MESSAGE)
    }
  }

  const toggle = () => {
    // stop()은 abort()와 달리 마지막으로 한 말까지 글자로 바꾼 뒤 끝냄
    if (recognizerRef.current) recognizerRef.current.stop()
    else start()
  }

  return {
    isSupported: !!getRecognizerConstructor(),
    // 다시 누르면 멈추는 상태 (기다리는 중 포함). 버튼 모양과 이름은 이 값으로 정함
    isActive: status !== 'idle',
    isListening: status === 'listening',
    error,
    toggle,
    cancel,
  }
}
