import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import FormError from '@/components/common/FormError'
import { Button } from '@/components/ui/button'
import FormField from '@/features/auth/components/FormField'
import { GROUP_RULES } from '@/features/group/api'
import { useJoinByInviteCode, useRunOnce } from '@/features/group/hooks/useGroups'
import { inviteCodeSchema, type InviteCodeForm } from '@/features/group/schemas'
import { getApiErrorMessage } from '@/utils/apiError'

// 초대 코드로 참여 (/groups/join): 참여하면 그 그룹 화면으로 감
const JoinGroupPage = () => {
  const navigate = useNavigate()
  const join = useJoinByInviteCode()
  const { run, busy } = useRunOnce()
  const form = useForm<InviteCodeForm>({
    resolver: zodResolver(inviteCodeSchema),
    defaultValues: { inviteCode: '' },
  })

  const onSubmit = ({ inviteCode }: InviteCodeForm) =>
    run(async () => {
      const group = await join.mutateAsync(inviteCode)
      navigate(`/groups/${group.groupId}`, { replace: true })
    })

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/groups" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 스터디 그룹
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">초대 코드로 참여</h1>
        <p className="mt-1 text-sm text-muted-foreground">그룹 멤버에게 받은 {GROUP_RULES.inviteCodeLength}자리 코드를 입력해 주세요.</p>
      </header>

      <form className="grid gap-5" noValidate onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
        <FormField
          id="inviteCode"
          label="초대 코드"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={GROUP_RULES.inviteCodeLength + 4}
          placeholder="예: AB3CD7EF"
          className="font-mono tracking-widest uppercase"
          error={form.formState.errors.inviteCode?.message}
          {...form.register('inviteCode')}
        />
        <FormError message={join.error ? getApiErrorMessage(join.error) : null} />
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? '참여하는 중…' : '참여하기'}
        </Button>
      </form>
    </main>
  )
}

export default JoinGroupPage
