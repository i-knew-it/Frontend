import { z } from 'zod'
import { GROUP_RULES as R } from '@/features/group/api'

// 백엔드 GroupService 검사 규칙과 같게 맞춤 (앞뒤 공백은 빼고 셈)

const name = z
  .string()
  .trim()
  .min(R.nameMin, `그룹 이름은 ${R.nameMin}자 이상이어야 해요.`)
  .max(R.nameMax, `그룹 이름은 ${R.nameMax}자 이하로 입력해 주세요.`)

const description = z.string().trim().max(R.descriptionMax, `소개는 ${R.descriptionMax}자 이하로 입력해 주세요.`)

const maxMembers = z
  .number({ message: '정원을 숫자로 입력해 주세요.' })
  .int('정원을 숫자로 입력해 주세요.')
  .min(R.membersMin, `정원은 ${R.membersMin}명 이상이어야 해요.`)
  .max(R.membersMax, `정원은 ${R.membersMax}명까지 정할 수 있어요.`)

const visibility = z.enum(['PUBLIC', 'PRIVATE'])

export const groupCreateSchema = z.object({ name, description, visibility, maxMembers })

export const groupUpdateSchema = z.object({
  name,
  description,
  visibility,
  maxMembers,
  notice: z.string().trim().max(R.noticeMax, `공지는 ${R.noticeMax}자 이하로 입력해 주세요.`),
  rankingEnabled: z.boolean(),
})

// 초대 코드: 공백 빼고 대문자로 바꿔서 8자리
export const inviteCodeSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .toUpperCase()
    .length(R.inviteCodeLength, `초대 코드 ${R.inviteCodeLength}자리를 입력해 주세요.`),
})

export type GroupCreateForm = z.infer<typeof groupCreateSchema>
export type GroupUpdateForm = z.infer<typeof groupUpdateSchema>
export type InviteCodeForm = z.infer<typeof inviteCodeSchema>
