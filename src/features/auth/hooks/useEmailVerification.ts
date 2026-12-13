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

// 가입 전 이메일 인증 단계 (인증번호 받기 → 번호 확인 → 가입용 토큰)
// 에러는 그대로 던지므로, 어느 입력칸에 보여 줄지는 화면에서 정함
export const useEmailVerification = () => {
  const [state, setState] = useState<VerificationState>(INITIAL_STATE)
  const [isSending, setIsSending] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  // [다시 받기]를 누를 수 있게 되는 시각 (ms)
  const [cooldownUntil, setCooldownUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  // 이메일을 고치는 등 초기화했을 때, 그 전에 보낸 요청의 결과가 늦게 와도 버리기 위한 번호
  const seq = useRef(0)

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
  const sendCode = async (email: string): Promise<void> => {
    const mySeq = ++seq.current
    setIsSending(true)
    try {
      await requestEmailVerificationCode(email)
      if (mySeq !== seq.current) return
      setState({ phase: 'sent', email, token: null, expiresAt: null })
      startCooldown(RESEND_INTERVAL_SECONDS)
    } catch (error) {
      // 너무 자주 요청한 경우(429)는 서버가 알려 준 시간만큼 버튼을 막아 둠
      const retryAfter = getRetryAfterSeconds(error)
      if (mySeq === seq.current && retryAfter) startCooldown(retryAfter)
      throw error
    } finally {
      if (mySeq === seq.current) setIsSending(false)
    }
  }

  // 인증번호 확인. 맞으면 토큰을 받아 인증 완료 상태가 됨
  const verify = async (code: string): Promise<void> => {
    if (state.phase !== 'sent' || !state.email) return
    const mySeq = seq.current
    const email = state.email
    setIsVerifying(true)
    try {
      const res = await verifyEmail(email, code)
      if (mySeq !== seq.current) return
      setState({ phase: 'verified', email, token: res.verificationToken, expiresAt: Date.now() + res.expiresInSeconds * 1000 })
    } finally {
      if (mySeq === seq.current) setIsVerifying(false)
    }
  }

  // 처음 상태로 (이메일을 고쳤거나, 가입 때 서버가 인증이 무효라고 했을 때)
  // 재발송 대기 시간은 서버가 이메일마다 세므로 남겨 두지 않음
  const reset = () => {
    seq.current += 1
    setState(INITIAL_STATE)
    setIsSending(false)
    setIsVerifying(false)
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
