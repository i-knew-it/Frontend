// 스터디 그룹 (백엔드 group 패키지)

// PUBLIC: 목록에 보이고 바로 참여 / PRIVATE: 초대 코드로만 참여
export type GroupVisibility = 'PUBLIC' | 'PRIVATE'
// 그룹 안에서 내 역할 (방장은 그룹마다 1명)
export type GroupRole = 'OWNER' | 'MEMBER'

// 그룹 멤버 한 명 (백엔드 GroupMemberResponse)
export interface GroupMember {
  userId: string
  nickname: string
  // 사진이 없으면 null (1시간 유효한 주소)
  profileImageUrl: string | null
  role: GroupRole
  joinedAt: string
}

// 그룹 상세 (백엔드 GroupDetailResponse)
// 멤버가 아니면 공개 그룹의 요약만 옴: joined=false, myRole·inviteCode·members는 null
export interface GroupDetail {
  groupId: string
  name: string
  description: string | null
  visibility: GroupVisibility
  // 공지 한 줄 (없으면 null)
  notice: string | null
  memberCount: number
  maxMembers: number
  // 그룹 간 순위 참여 여부 (순위 화면은 아직 없음)
  rankingEnabled: boolean
  joined: boolean
  myRole: GroupRole | null
  // 8자리 초대 코드 (멤버 모두에게 보임)
  inviteCode: string | null
  members: GroupMember[] | null
}

// 내 그룹 목록 한 줄 (백엔드 MyGroupResponse)
export interface MyGroup {
  groupId: string
  name: string
  visibility: GroupVisibility
  notice: string | null
  memberCount: number
  maxMembers: number
  role: GroupRole
}

// 공개 그룹 목록 한 줄 (백엔드 GroupSummaryResponse)
export interface GroupSummary {
  groupId: string
  name: string
  description: string | null
  visibility: GroupVisibility
  memberCount: number
  maxMembers: number
  // 내가 이미 멤버인지
  joined: boolean
}

// GET /groups 응답 한 페이지 (최신순, 마지막 페이지면 nextCursor가 null)
export interface GroupListResponse {
  items: GroupSummary[]
  nextCursor: string | null
}

// 그룹 만들기 (maxMembers를 생략하면 30)
export interface GroupCreateRequest {
  name: string
  description?: string
  visibility: GroupVisibility
  maxMembers?: number
}

// 그룹 수정 (보낸 항목만 바뀜. description·notice는 빈 문자열을 보내면 지워짐)
export interface GroupUpdateRequest {
  name?: string
  description?: string
  visibility?: GroupVisibility
  maxMembers?: number
  notice?: string
  rankingEnabled?: boolean
}
