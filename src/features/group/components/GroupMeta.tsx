import type { GroupRole, GroupVisibility } from '@/features/group/types'

const VISIBILITY_LABELS: Record<GroupVisibility, string> = { PUBLIC: '공개', PRIVATE: '비공개' }

interface GroupMetaProps {
  visibility: GroupVisibility
  memberCount: number
  maxMembers: number
  role?: GroupRole | null
}

// 그룹 한 줄 정보: 공개 여부 · 인원 · (방장이면) 방장 표시
const GroupMeta = ({ visibility, memberCount, maxMembers, role }: GroupMetaProps) => (
  <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
    <span className="rounded-full bg-muted px-2 py-0.5">{VISIBILITY_LABELS[visibility]}</span>
    <span>
      {memberCount} / {maxMembers}명
      {memberCount >= maxMembers && ' · 정원 마감'}
    </span>
    {role === 'OWNER' && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">방장</span>}
  </p>
)

export default GroupMeta
