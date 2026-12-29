import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import FormError from '@/components/common/FormError'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from 'cn'
import { useAuthStore } from '@/features/auth/authStore'
import { isForbidden } from '@/features/group/api'
import AttendanceBoard from '@/features/group/components/AttendanceBoard'
import ConfirmAction from '@/features/group/components/ConfirmAction'
import GroupFeed from '@/features/group/components/GroupFeed'
import GroupMeta from '@/features/group/components/GroupMeta'
import MemberAvatar from '@/features/group/components/MemberAvatar'
import {
  useGroup,
  useGroupAttendance,
  useJoinPublicGroup,
  useLeaveGroup,
  useRunOnce,
} from '@/features/group/hooks/useGroups'
import type { GroupDetail } from '@/features/group/types'
import { getApiErrorMessage } from '@/utils/apiError'


// 초대 코드와 복사 버튼 (복사가 막힌 브라우저에서는 코드를 직접 보고 적을 수 있게 안내)
const InviteCode = ({ code }: { code: string }) => {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }
  return (
    <section className="grid gap-2 rounded-3xl border border-border p-5" aria-labelledby="invite-title">
      <h2 id="invite-title" className="font-semibold">
        초대 코드
      </h2>
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-xl tracking-widest">{code}</span>
        <Button type="button" variant="outline" onClick={() => void copy()}>
          복사
        </Button>
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {status === 'copied' && '복사했어요. 친구에게 보내 주세요.'}
        {status === 'failed' && '복사하지 못했어요. 코드를 직접 알려 주세요.'}
        {status === 'idle' && '친구가 "초대 코드로 참여"에 이 코드를 입력하면 들어와요.'}
      </p>
    </section>
  )
}

const MemberList = ({ group, myUserId }: { group: GroupDetail; myUserId: string | undefined }) => (
  <section className="grid gap-3" aria-labelledby="members-title">
    <h2 id="members-title" className="font-semibold">
      멤버 <span className="text-sm font-normal text-muted-foreground">{group.memberCount}명</span>
    </h2>
    <ul className="grid gap-2">
      {group.members?.map((member) => (
        <li key={member.userId} className="flex items-center gap-3">
          <MemberAvatar nickname={member.nickname} imageUrl={member.profileImageUrl} />
          <span className="text-sm">
            {member.nickname}
            {member.userId === myUserId && <span className="ml-1 text-muted-foreground">(나)</span>}
          </span>
          {member.role === 'OWNER' && (
            <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">방장</span>
          )}
        </li>
      ))}
    </ul>
  </section>
)

// 그룹 상세 (/groups/:groupId)
// 멤버: 공지·초대 코드·멤버 목록·나가기 (방장은 관리 화면으로) / 멤버가 아닌 공개 그룹: 요약과 [참여하기]
const GroupDetailPage = () => {
  const { groupId = '' } = useParams()
  const navigate = useNavigate()
  const myUserId = useAuthStore((state) => state.user?.id)
  const group = useGroup(groupId)
  const join = useJoinPublicGroup()
  const leave = useLeaveGroup()
  const { run, busy } = useRunOnce()

  const handleJoin = () => run(() => join.mutateAsync(groupId))
  const handleLeave = () =>
    run(async () => {
      await leave.mutateAsync(groupId)
      navigate('/groups', { replace: true })
    })

  // 403이면 예전에 받아 둔 데이터가 남아 있어도 보여 주지 않음 (내보내진 뒤 등)
  const forbidden = group.isError && isForbidden(group.error)
  const data = forbidden ? undefined : group.data
  const isFull = !!data && data.memberCount >= data.maxMembers
  // 출석판은 멤버만 볼 수 있어서 참여한 그룹일 때만 받음
  const attendance = useGroupAttendance(groupId, !!data?.joined)

  return (
    <main className="grid gap-6 px-6 py-8">
      <Link to="/groups" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
        ← 스터디 그룹
      </Link>

      {group.isPending && <div className="h-40 animate-pulse rounded-3xl bg-muted" aria-label="불러오는 중" />}
      {forbidden && (
        <div className="grid gap-3 rounded-3xl bg-muted p-5">
          <p className="text-sm">그룹을 볼 수 없어요. 없어졌거나, 참여하지 않은 비공개 그룹이에요.</p>
          <Link to="/groups" className={cn(buttonVariants({ variant: 'outline' }), 'w-fit')}>
            그룹 목록으로
          </Link>
        </div>
      )}
      {group.isError && !data && !forbidden && (
        <ErrorRetry error={group.error} onRetry={() => void group.refetch()} />
      )}

      {data && (
        <>
          <header className="grid gap-2">
            <h1 className="text-2xl font-semibold">{data.name}</h1>
            <GroupMeta
              visibility={data.visibility}
              memberCount={data.memberCount}
              maxMembers={data.maxMembers}
              role={data.myRole}
            />
            {data.description && <p className="text-sm whitespace-pre-line text-muted-foreground">{data.description}</p>}
          </header>

          {data.notice && (
            <p className="rounded-2xl bg-muted px-4 py-3 text-sm">
              <span className="mr-1" aria-hidden="true">
                📢
              </span>
              <span className="sr-only">공지: </span>
              {data.notice}
            </p>
          )}

          {!data.joined && (
            <div className="grid gap-2">
              <FormError message={join.error ? getApiErrorMessage(join.error) : null} />
              <Button type="button" size="lg" disabled={busy || isFull} onClick={() => void handleJoin()}>
                {isFull ? '정원이 가득 찼어요' : busy ? '참여하는 중…' : '참여하기'}
              </Button>
            </div>
          )}

          {data.joined && (
            <>
              {data.myRole === 'OWNER' && (
                <Link
                  to={`/groups/${data.groupId}/manage`}
                  className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full')}
                >
                  그룹 관리
                </Link>
              )}
              {data.inviteCode && <InviteCode code={data.inviteCode} />}
              {/* 다시 받기가 실패하면 예전 출석판이 있어도 알려 주고 다시 시도할 수 있게 함 */}
              {attendance.isError && <ErrorRetry error={attendance.error} onRetry={() => void attendance.refetch()} />}
              {attendance.data ? (
                <AttendanceBoard attendance={attendance.data} myUserId={myUserId} />
              ) : (
                <>
                  {/* 출석판을 받기 전이나 못 받았을 때는 멤버 목록만 */}
                  {attendance.isPending && !attendance.isError && (
                    <div className="h-28 animate-pulse rounded-3xl bg-muted" aria-label="출석판 불러오는 중" />
                  )}
                  <MemberList group={data} myUserId={myUserId} />
                </>
              )}

              <GroupFeed groupId={data.groupId} />

              <div className="grid gap-2">
                <FormError message={leave.error ? getApiErrorMessage(leave.error) : null} />
                <ConfirmAction
                  label="그룹 나가기"
                  question={
                    data.myRole === 'OWNER'
                      ? '방장이 나가면 가장 먼저 들어온 멤버가 방장이 돼요. 혼자라면 그룹이 지워져요. 나갈까요?'
                      : '이 그룹에서 나갈까요?'
                  }
                  confirmLabel="나가기"
                  busyLabel="나가는 중…"
                  busy={busy}
                  onConfirm={handleLeave}
                />
              </div>
            </>
          )}
        </>
      )}
    </main>
  )
}

export default GroupDetailPage
