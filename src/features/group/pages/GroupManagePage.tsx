import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import FormError from '@/components/common/FormError'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Label } from '@/components/ui/label'
import { cn } from 'cn'
import FormField from '@/features/auth/components/FormField'
import { GROUP_RULES, isForbidden } from '@/features/group/api'
import ConfirmAction from '@/features/group/components/ConfirmAction'
import GroupFormFields, { textareaClass } from '@/features/group/components/GroupFormFields'
import MemberAvatar from '@/features/group/components/MemberAvatar'
import {
  useChangeGroupOwner,
  useDeleteGroup,
  useGroup,
  useKickMember,
  useRegenerateInviteCode,
  useRunOnce,
  useUpdateGroup,
} from '@/features/group/hooks/useGroups'
import { groupUpdateSchema, type GroupUpdateForm } from '@/features/group/schemas'
import type { GroupDetail } from '@/features/group/types'
import { getApiErrorMessage } from '@/utils/apiError'

type RunOnce = ReturnType<typeof useRunOnce>

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="grid gap-4 rounded-3xl border border-border p-5">
    <h2 className="font-semibold">{title}</h2>
    {children}
  </section>
)

// 그룹 정보 수정 (이름·소개·공지·공개 여부·정원·순위 참여)
const EditGroupForm = ({ group, lock }: { group: GroupDetail; lock: RunOnce }) => {
  const update = useUpdateGroup()
  const [saved, setSaved] = useState(false)
  const form = useForm<GroupUpdateForm>({
    resolver: zodResolver(groupUpdateSchema),
    defaultValues: {
      name: group.name,
      description: group.description ?? '',
      notice: group.notice ?? '',
      visibility: group.visibility,
      maxMembers: group.maxMembers,
      rankingEnabled: group.rankingEnabled,
    },
  })
  const { errors, isDirty } = form.formState

  const onSubmit = (values: GroupUpdateForm) => {
    // 정원은 지금 멤버 수보다 작게 못 함 (서버도 막지만 먼저 알려 줌)
    if (values.maxMembers < group.memberCount) {
      form.setError('maxMembers', { message: `지금 멤버가 ${group.memberCount}명이라 그보다 적게 할 수 없어요.` })
      return
    }
    setSaved(false)
    return lock.run(async () => {
      // 빈 소개·공지는 빈 문자열로 보내면 서버가 지움
      const updated = await update.mutateAsync({ groupId: group.groupId, body: values })
      // 저장된 값을 새 기준으로 삼아 [저장]이 다시 꺼지게 함
      form.reset({
        name: updated.name,
        description: updated.description ?? '',
        notice: updated.notice ?? '',
        visibility: updated.visibility,
        maxMembers: updated.maxMembers,
        rankingEnabled: updated.rankingEnabled,
      })
      setSaved(true)
    })
  }

  return (
    <form className="grid gap-5" noValidate onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
      {/* 저장하는 동안 입력을 잠금: 응답으로 폼을 새 기준값에 맞출 때 그사이 입력한 내용이 지워지지 않게 */}
      <fieldset disabled={update.isPending} className="grid min-w-0 gap-5">
        <FormField
          id="name"
          label="그룹 이름"
          maxLength={GROUP_RULES.nameMax}
          description={`${GROUP_RULES.nameMin}~${GROUP_RULES.nameMax}자`}
          error={errors.name?.message}
          {...form.register('name')}
        />
        <div className="grid gap-2">
          <Label htmlFor="notice">공지 (선택)</Label>
          <textarea
            id="notice"
            rows={2}
            className={textareaClass}
            maxLength={GROUP_RULES.noticeMax}
            placeholder="멤버에게 보일 한 줄 공지"
            aria-invalid={errors.notice ? true : undefined}
            aria-describedby="notice-message"
            {...form.register('notice')}
          />
          <p id="notice-message" className={errors.notice ? 'text-sm text-destructive' : 'text-xs text-muted-foreground'}>
            {errors.notice?.message ?? `${GROUP_RULES.noticeMax}자 이하, 비우면 공지가 지워져요`}
          </p>
        </div>
        <GroupFormFields form={form} />
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border p-4">
          <input type="checkbox" className="mt-1 size-4 accent-primary" {...form.register('rankingEnabled')} />
          <span className="grid gap-0.5">
            <span className="text-sm font-medium">그룹 간 순위에 참여</span>
            <span className="text-xs text-muted-foreground">
              활동 중인 멤버가 3명 이상이면 주간 참여율로 다른 그룹과 순위를 겨뤄요. 끄면 순위에서 빠져요.
            </span>
          </span>
        </label>
      </fieldset>
      <FormError message={update.error ? getApiErrorMessage(update.error) : null} />
      <p className="text-sm text-primary" aria-live="polite">
        {saved && !isDirty ? '저장했어요.' : ''}
      </p>
      <Button type="submit" disabled={lock.busy || !isDirty}>
        {update.isPending ? '저장하는 중…' : '저장'}
      </Button>
    </form>
  )
}

// 그룹 관리 (/groups/:groupId/manage, 방장만): 정보 수정, 초대 코드 새로 받기, 멤버 관리, 그룹 삭제
// 작업은 한 번에 하나만 (잠금 하나를 같이 씀)
const GroupManagePage = () => {
  const { groupId = '' } = useParams()
  const navigate = useNavigate()
  const group = useGroup(groupId)
  const lock = useRunOnce()
  const regenerate = useRegenerateInviteCode()
  const changeOwner = useChangeGroupOwner()
  const kick = useKickMember()
  const remove = useDeleteGroup()
  // 어느 멤버에 대한 작업이 실패했는지 (그 멤버 줄 아래에만 오류를 보여 줌)
  const [memberError, setMemberError] = useState<{ userId: string; message: string } | null>(null)

  // 403이면 예전에 받아 둔 데이터가 남아 있어도 보여 주지 않음 (그룹이 지워졌거나 내보내진 뒤 등)
  const forbidden = group.isError && isForbidden(group.error)
  const data = forbidden ? undefined : group.data
  if (data && data.myRole !== 'OWNER') {
    // 방장이 아니면(방장을 넘긴 뒤 포함) 그룹 화면으로
    return <Navigate to={`/groups/${groupId}`} replace />
  }

  const runForMember = (userId: string, task: () => Promise<unknown>) =>
    lock.run(async () => {
      setMemberError(null)
      try {
        await task()
      } catch (error) {
        setMemberError({ userId, message: getApiErrorMessage(error) })
        throw error
      }
    })

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to={`/groups/${groupId}`} className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← {data?.name ?? '그룹'}
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">그룹 관리</h1>
      </header>

      {group.isPending && <div className="h-40 animate-pulse rounded-3xl bg-muted" aria-label="불러오는 중" />}
      {forbidden && (
        <div className="grid gap-3 rounded-3xl bg-muted p-5">
          <p className="text-sm">그룹을 볼 수 없어요. 없어졌거나, 더는 이 그룹의 멤버가 아니에요.</p>
          <Link to="/groups" className={cn(buttonVariants({ variant: 'outline' }), 'w-fit')}>
            그룹 목록으로
          </Link>
        </div>
      )}
      {group.isError && !data && !forbidden && <ErrorRetry error={group.error} onRetry={() => void group.refetch()} />}

      {data && (
        <>
          <Section title="그룹 정보">
            <EditGroupForm key={data.groupId} group={data} lock={lock} />
          </Section>

          <Section title="초대 코드">
            <p className="font-mono text-xl tracking-widest">{data.inviteCode}</p>
            <FormError message={regenerate.error ? getApiErrorMessage(regenerate.error) : null} />
            <ConfirmAction
              label="새 코드 받기"
              question="새 코드를 받으면 지금 코드는 바로 못 써요. 바꿀까요?"
              confirmLabel="새 코드 받기"
              busyLabel="바꾸는 중…"
              busy={lock.busy}
              onConfirm={() => lock.run(() => regenerate.mutateAsync(groupId))}
            />
          </Section>

          <Section title={`멤버 ${data.memberCount}명`}>
            <ul className="grid gap-4">
              {data.members?.map((member) => (
                <li key={member.userId} className="grid gap-2">
                  <div className="flex items-center gap-3">
                    <MemberAvatar nickname={member.nickname} imageUrl={member.profileImageUrl} />
                    <span className="text-sm">{member.nickname}</span>
                    {member.role === 'OWNER' && (
                      <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">방장 (나)</span>
                    )}
                  </div>
                  {member.role !== 'OWNER' && (
                    <div className="flex flex-wrap gap-2 pl-13">
                      <ConfirmAction
                        size="sm"
                        label="방장 넘기기"
                        question={`${member.nickname}님에게 방장을 넘길까요? 나는 일반 멤버가 돼요.`}
                        confirmLabel="넘기기"
                        busyLabel="넘기는 중…"
                        busy={lock.busy}
                        onConfirm={() =>
                          runForMember(member.userId, () =>
                            changeOwner.mutateAsync({ groupId, userId: member.userId }),
                          )
                        }
                      />
                      <ConfirmAction
                        size="sm"
                        label="내보내기"
                        question={`${member.nickname}님을 그룹에서 내보낼까요?`}
                        confirmLabel="내보내기"
                        busyLabel="내보내는 중…"
                        busy={lock.busy}
                        onConfirm={() =>
                          runForMember(member.userId, () => kick.mutateAsync({ groupId, userId: member.userId }))
                        }
                      />
                    </div>
                  )}
                  {memberError?.userId === member.userId && <FormError message={memberError.message} />}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="그룹 삭제">
            <p className="text-sm text-muted-foreground">그룹과 멤버 정보가 모두 지워지고 되돌릴 수 없어요.</p>
            <FormError message={remove.error ? getApiErrorMessage(remove.error) : null} />
            <ConfirmAction
              label="그룹 삭제"
              question={`"${data.name}" 그룹을 삭제할까요? 되돌릴 수 없어요.`}
              confirmLabel="삭제"
              busyLabel="삭제하는 중…"
              busy={lock.busy}
              onConfirm={() =>
                lock.run(async () => {
                  await remove.mutateAsync(groupId)
                  navigate('/groups', { replace: true })
                })
              }
            />
          </Section>
        </>
      )}
    </main>
  )
}

export default GroupManagePage
