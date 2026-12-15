import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import MemberAvatar from '@/features/group/components/MemberAvatar'
import { usePokeMember, useRunOnce } from '@/features/group/hooks/useGroups'
import type { AttendanceMember, GroupAttendance, GroupStreak } from '@/features/group/types'
import { getApiErrorMessage } from '@/utils/apiError'

// 그룹 스트릭 카드: 며칠 연속인지와 오늘 몇 명이 더 해야 이어지는지
const GroupStreakCard = ({ streak }: { streak: GroupStreak }) => {
  const { current, todayLearned, todayRequired, todayAchieved } = streak
  const remaining = Math.max(todayRequired - todayLearned, 0)
  const percent = todayRequired > 0 ? Math.min(100, Math.round((todayLearned / todayRequired) * 100)) : 0

  let message: string
  if (todayAchieved) message = '오늘 목표를 채웠어요. 스트릭이 이어져요!'
  else if (current > 0) message = `오늘 ${remaining}명 더 공부하면 ${current + 1}일째가 돼요.`
  else message = `오늘 ${remaining}명 더 공부하면 스트릭이 시작돼요.`

  return (
    <section className="grid gap-3 rounded-3xl bg-primary/5 p-5" aria-labelledby="streak-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="streak-title" className="font-semibold">
          그룹 스트릭
        </h2>
        <p className="text-2xl font-semibold">
          <span aria-hidden="true">🔥 </span>
          {current}일
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="오늘 공부한 멤버"
        aria-valuemin={0}
        aria-valuemax={todayRequired}
        aria-valuenow={Math.min(todayLearned, todayRequired)}
        aria-valuetext={`${todayRequired}명 중 ${todayLearned}명`}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-sm">{message}</p>
      <p className="text-xs text-muted-foreground">
        오늘 {todayLearned}명 공부 · 목표 {todayRequired}명 (멤버 절반 이상이 공부한 날이 이어지면 늘어요)
      </p>
    </section>
  )
}

interface MemberRowProps {
  member: AttendanceMember
  isMe: boolean
  // 이 멤버를 찌르는 중인지 / 다른 찌르기가 진행 중인지
  poking: boolean
  busy: boolean
  error: string | null
  onPoke: () => void
}

const MemberRow = ({ member, isMe, poking, busy, error, onPoke }: MemberRowProps) => {
  let action
  if (member.learnedToday) {
    action = <span className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">✅ 오늘 완료</span>
  } else if (isMe) {
    // 나는 아직이면 바로 풀러 갈 수 있게
    action = (
      <Link to="/question" className={buttonVariants({ size: 'sm' })}>
        오늘의 질문 풀기
      </Link>
    )
  } else {
    action = (
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={busy || member.pokedByMeToday}
        aria-label={member.pokedByMeToday ? `${member.nickname}님을 오늘 찔렀어요` : `${member.nickname}님 콕 찌르기`}
        onClick={onPoke}
      >
        {member.pokedByMeToday ? '찔렀어요' : poking ? '찌르는 중…' : '👉 콕 찌르기'}
      </Button>
    )
  }

  return (
    <li className="grid gap-1">
      <div className="flex items-center gap-3">
        <MemberAvatar nickname={member.nickname} imageUrl={member.profileImageUrl} />
        <div className="grid min-w-0">
          <span className="truncate text-sm">
            {member.nickname}
            {isMe && <span className="ml-1 text-muted-foreground">(나)</span>}
            {member.role === 'OWNER' && (
              <span className="ml-1.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs text-primary">방장</span>
            )}
          </span>
          <span className="text-xs text-muted-foreground">
            {member.currentStreak > 0 ? `🔥 ${member.currentStreak}일 연속` : '아직 연속 기록 없음'}
          </span>
        </div>
        <div className="ml-auto shrink-0">{action}</div>
      </div>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </li>
  )
}

// 출석판: 그룹 스트릭과 멤버별 오늘 공부 여부, 아직인 멤버는 콕 찌르기
const AttendanceBoard = ({ attendance, myUserId }: { attendance: GroupAttendance; myUserId: string | undefined }) => {
  const poke = usePokeMember()
  const { run, busy } = useRunOnce()
  const [pokingId, setPokingId] = useState<string | null>(null)
  // 어느 멤버를 찌르다 실패했는지 (그 멤버 줄 아래에만 보여 줌)
  const [pokeError, setPokeError] = useState<{ userId: string; message: string } | null>(null)

  const handlePoke = (userId: string) =>
    void run(async () => {
      setPokeError(null)
      setPokingId(userId)
      try {
        await poke.mutateAsync({ groupId: attendance.groupId, userId })
      } catch (error) {
        setPokeError({ userId, message: getApiErrorMessage(error) })
        throw error
      } finally {
        setPokingId(null)
      }
    })

  const learnedCount = attendance.members.filter((member) => member.learnedToday).length

  return (
    <>
      <GroupStreakCard streak={attendance.groupStreak} />
      <section className="grid gap-3" aria-labelledby="attendance-title">
        <h2 id="attendance-title" className="font-semibold">
          오늘 출석{' '}
          <span className="text-sm font-normal text-muted-foreground">
            {learnedCount} / {attendance.members.length}명
          </span>
        </h2>
        <ul className="grid gap-3">
          {attendance.members.map((member) => (
            <MemberRow
              key={member.userId}
              member={member}
              isMe={member.userId === myUserId}
              poking={pokingId === member.userId}
              busy={busy}
              error={pokeError?.userId === member.userId ? pokeError.message : null}
              onPoke={() => handlePoke(member.userId)}
            />
          ))}
        </ul>
      </section>
    </>
  )
}

export default AttendanceBoard
