import type { Path, UseFormReturn } from 'react-hook-form'
import { Label } from '@/components/ui/label'
import FormField from '@/features/auth/components/FormField'
import { GROUP_RULES } from '@/features/group/api'
import type { GroupCreateForm } from '@/features/group/schemas'

export const textareaClass =
  'min-h-20 w-full rounded-3xl border border-input bg-input/30 px-3 py-2 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm'

const VISIBILITY_OPTIONS = [
  { value: 'PUBLIC', label: '공개', hint: '공개 그룹 목록에 보이고, 누구나 바로 참여해요' },
  { value: 'PRIVATE', label: '비공개', hint: '초대 코드를 아는 사람만 참여해요' },
] as const

// 만들기·수정 화면이 같이 쓰는 입력: 소개, 공개 여부, 정원
// (수정 폼은 공지가 더 있어서, 이 세 항목을 가진 폼이면 모두 받음)
const GroupFormFields = <T extends GroupCreateForm>({ form }: { form: UseFormReturn<T> }) => {
  const errors = form.formState.errors as Partial<Record<keyof GroupCreateForm, { message?: string }>>
  const field = (name: keyof GroupCreateForm) => name as Path<T>

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="description">소개 (선택)</Label>
        <textarea
          id="description"
          className={textareaClass}
          maxLength={GROUP_RULES.descriptionMax}
          placeholder="어떤 그룹인지 알려 주세요"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby="description-message"
          {...form.register(field('description'))}
        />
        <p
          id="description-message"
          className={errors.description ? 'text-sm text-destructive' : 'text-xs text-muted-foreground'}
        >
          {errors.description?.message ?? `${GROUP_RULES.descriptionMax}자 이하`}
        </p>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">공개 여부</legend>
        {VISIBILITY_OPTIONS.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border p-3 has-checked:border-primary has-checked:bg-primary/5"
          >
            <input type="radio" value={option.value} className="mt-1" {...form.register(field('visibility'))} />
            <span className="grid gap-0.5">
              <span className="text-sm font-medium">{option.label}</span>
              <span className="text-xs text-muted-foreground">{option.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <FormField
        id="maxMembers"
        label="정원"
        type="number"
        inputMode="numeric"
        min={GROUP_RULES.membersMin}
        max={GROUP_RULES.membersMax}
        description={`${GROUP_RULES.membersMin}~${GROUP_RULES.membersMax}명`}
        error={errors.maxMembers?.message}
        {...form.register(field('maxMembers'), { valueAsNumber: true })}
      />
    </>
  )
}

export default GroupFormFields
