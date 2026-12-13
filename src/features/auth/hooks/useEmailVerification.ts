import { useEffect, useRef, useState } from 'react'
import { requestEmailVerificationCode, verifyEmail } from '@/features/auth/api'
import { getRetryAfterSeconds } from '@/utils/apiError'

// 서버의 재발송 간격 (60초). 이 시간 동안은 [다시 받기]를 막아 둠
const RESEND_INTERVAL_SECONDS = 60
// 토큰이 곧 만료되면 가입 요청이 가는 사이 끝날 수 있어서, 이만큼 남았을 때부터 만료로 봄
const TOKEN_EXPIRY_MARGIN_MS = 30 * 1000

// idle: 아직 안 보냄 / sent: 번호를 보냄(입력 대기) / verified: 인증 완료(토큰 있음)
export type VerificationPhase = 'idle' | 'sent' | 'verified'

interface VerificationState {
  phase: VerificationPhase
  // 번호를 보낸·인증한 이메일 (입력칸의 이메일이 이것과 다르면 인증이 무효)
  email: string | null
  token: string | null
  // 토큰 만료 시각 (ms)
  expiresAt: number | null
}

const INITIAL_STATE: VerificationState = { phase: 'idle', email: null, token: null, expiresAt: null }

// 요청 결과
// - done: 이번 요청이 반영됨
// - stale: 기다리는 사이 이메일을 고치거나 다시 받아서 이 결과는 버림 (화면에서 아무것도 하지 않아야 함)
// - busy: 이미 확인 중이라 보내지 않음
export type VerificationResult = 'done' | 'stale' | 'busy'

// 가입 전 이메일 인증 단계 (인증번호 받기 → 번호 확인 → 가입용 토큰)
// 지금 단계의 요청이 실패했을 때만 에러를 던지므로, 어느 입력칸에 보여 줄지는 화면에서 정함
// (이미 버린 요청의 에러는 던지지 않음: A 이메일의 409가 B 이메일 칸에 뜨는 일 방지)
export const useEmailVerification = () => {
  const [state, setState] = useState<VerificationState>(INITIAL_STATE)
  const [isSending, setIsSending] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  // [다시 받기]를 누를 수 있게 되는 시각 (ms)
  const [cooldownUntil, setCooldownUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  // 이메일을 고치는 등 초기화했을 때, 그 전에 보낸 요청의 결과가 늦게 와도 버리기 위한 번호 (요청 세대)
  const seq = useRef(0)
  // 확인 요청 잠금. state는 다음 렌더에야 바뀌어서, Enter를 빠르게 여러 번 누르면 같은 렌더 안에서 여러 번 불릴 수 있음
  const verifyingRef = useRef(false)
  // 발송 중 표시 (같은 이유로 ref). 다시 받는 중에는 번호 확인을 막음:
  // 새 번호가 오면 지금 입력한 이전 번호는 무효라, 확인 결과가 새 발송 결과와 뒤섞일 수 있음
  const sendingRef = useRef(false)

  // 새 세대 시작: 이전 요청의 결과를 버리고, 그 요청들이 켜 둔 로딩 표시도 함께 끔
  // (버린 요청의 finally는 로딩을 끄지 않으므로 여기서 꺼야 "확인 중…"에 멈추지 않음)
  const startGeneration = () => {
    seq.current += 1
    verifyingRef.current = false
    sendingRef.current = false
    setIsSending(false)
    setIsVerifying(false)
    return seq.current
  }

  // 재발송 대기 중에만 1초마다 남은 시간을 갱신
  useEffect(() => {
    if (cooldownUntil <= Date.now()) return
    const id = setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= cooldownUntil) clearInterval(id)
    }, 1000)
    return () => clearInterval(id)
  }, [cooldownUntil])

  const cooldownSeconds = Math.max(0, Math.ceil((cooldownUntil - now) / 1000))

  const startCooldown = (seconds: number) => {
    const start = Date.now()
    setNow(start)
    setCooldownUntil(start + seconds * 1000)
  }

  // 인증번호 발송. 이미 다른 이메일로 진행 중이었다면 처음부터 다시 시작함
  // 다시 받으면 진행 중이던 확인 요청도 버림 (이전 번호는 서버에서도 무효가 됨)
  const sendCode = async (email: string): Promise<VerificationResult> => {
    const mySeq = startGeneration()
    sendingRef.current = true
    setIsSending(true)
    try {
      await requestEmailVerificationCode(email)
      if (mySeq !== seq.current) return 'stale'
      setState({ phase: 'sent', email, token: null, expiresAt: null })
      startCooldown(RESEND_INTERVAL_SECONDS)
      return 'done'
    } catch (error) {
      if (mySeq !== seq.current) return 'stale'
      // 너무 자주 요청한 경우(429)는 서버가 알려 준 시간만큼 버튼을 막아 둠
      const retryAfter = getRetryAfterSeconds(error)
      if (retryAfter) startCooldown(retryAfter)
      throw error
    } finally {
      if (mySeq === seq.current) {
        sendingRef.current = false
        setIsSending(false)
      }
    }
  }

  // 인증번호 확인. 맞으면 토큰을 받아 인증 완료 상태가 됨
  const verify = async (code: string): Promise<VerificationResult> => {
    if (state.phase !== 'sent' || !state.email) return 'stale'
    // 이미 확인 중이거나 번호를 다시 받는 중이면 보내지 않음
    if (verifyingRef.current || sendingRef.current) return 'busy'
    verifyingRef.current = true
    const mySeq = seq.current
    const email = state.email
    setIsVerifying(true)
    try {
      const res = await verifyEmail(email, code)
      if (mySeq !== seq.current) return 'stale'
      setState({ phase: 'verified', email, token: res.verificationToken, expiresAt: Date.now() + res.expiresInSeconds * 1000 })
      return 'done'
    } catch (error) {
      if (mySeq !== seq.current) return 'stale'
      throw error
    } finally {
      // 버린 요청이면 새 세대가 이미 잠금·로딩을 풀어 두었으므로 건드리지 않음
      if (mySeq === seq.current) {
        verifyingRef.current = false
        setIsVerifying(false)
      }
    }
  }

  // 처음 상태로 (이메일을 고쳤거나, 가입 때 서버가 인증이 무효라고 했을 때)
  // 재발송 대기 시간은 서버가 이메일마다 세므로 남겨 두지 않음 (429로 막혀 있던 시간도 포함)
  const reset = () => {
    startGeneration()
    setState(INITIAL_STATE)
    setCooldownUntil(0)
  }

  // 이 이메일로 가입할 때 쓸 토큰 (인증한 이메일과 다르거나 곧 만료되면 null)
  const getTokenFor = (email: string): string | null => {
    if (state.phase !== 'verified' || state.email !== email || !state.token || !state.expiresAt) return null
    if (Date.now() > state.expiresAt - TOKEN_EXPIRY_MARGIN_MS) return null
    return state.token
  }

  return {
    phase: state.phase,
    verifiedEmail: state.phase === 'verified' ? state.email : null,
    isSending,
    isVerifying,
    cooldownSeconds,
    sendCode,
    verify,
    reset,
    getTokenFor,
  }
}
