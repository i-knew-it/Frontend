import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import FormError from '@/components/common/FormError'
import { Button } from '@/components/ui/button'
import FormField from '@/features/auth/components/FormField'
import { GROUP_RULES } from '@/features/group/api'
import GroupFormFields from '@/features/group/components/GroupFormFields'
import { useCreateGroup, useRunOnce } from '@/features/group/hooks/useGroups'
import { groupCreateSchema, type GroupCreateForm } from '@/features/group/schemas'
import { getApiErrorMessage } from '@/utils/apiError'

// 그룹 만들기 (/groups/new): 만든 사람이 방장이 되고, 만들면 그 그룹 화면으로 감
const CreateGroupPage = () => {
  const navigate = useNavigate()
  const create = useCreateGroup()
  const { run, busy } = useRunOnce()
  const form = useForm<GroupCreateForm>({
    resolver: zodResolver(groupCreateSchema),
    defaultValues: { name: '', description: '', visibility: 'PUBLIC', maxMembers: GROUP_RULES.membersDefault },
  })
  const { errors } = form.formState

  const onSubmit = (values: GroupCreateForm) =>
    run(async () => {
      const group = await create.mutateAsync({
        name: values.name,
        description: values.description || undefined,
        visibility: values.visibility,
        maxMembers: values.maxMembers,
      })
      // 뒤로 가기로 만들기 화면에 다시 오지 않게 바꿔치기
      navigate(`/groups/${group.groupId}`, { replace: true })
    })

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/groups" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 스터디 그룹
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">그룹 만들기</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          그룹은 {GROUP_RULES.ownedMax}개까지 만들 수 있어요. 만든 사람이 방장이 돼요.
        </p>
      </header>

      <form className="grid gap-5" noValidate onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
        <FormField
          id="name"
          label="그룹 이름"
          maxLength={GROUP_RULES.nameMax}
          description={`${GROUP_RULES.nameMin}~${GROUP_RULES.nameMax}자`}
          error={errors.name?.message}
          {...form.register('name')}
        />
        <GroupFormFields form={form} />
        <FormError message={create.error ? getApiErrorMessage(create.error) : null} />
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? '만드는 중…' : '그룹 만들기'}
        </Button>
      </form>
    </main>
  )
}

export default CreateGroupPage
