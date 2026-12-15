import axios from 'axios'
import { apiClient } from '@/api/client'
import type {
  GroupCreateRequest,
  GroupDetail,
  GroupListResponse,
  GroupUpdateRequest,
  MyGroup,
} from '@/features/group/types'

// 그룹 규칙 (백엔드 GroupService와 같게 맞춤)
export const GROUP_RULES = {
  nameMin: 2,
  nameMax: 30,
  descriptionMax: 200,
  noticeMax: 100,
  membersMin: 2,
  membersMax: 50,
  membersDefault: 30,
  searchMax: 30,
  inviteCodeLength: 8,
  // 만든 그룹 / 참여한 그룹 최대 개수
  ownedMax: 3,
  joinedMax: 5,
} as const

const PUBLIC_PAGE_SIZE = 20

const groupPath = (groupId: string) => `/groups/${encodeURIComponent(groupId)}`

// 그룹 만들기 → 만든 그룹 상세 (만든 사람이 방장)
// 409 GROUP_CREATE_LIMIT_EXCEEDED(만든 그룹 3개) / GROUP_JOIN_LIMIT_EXCEEDED(참여 그룹 5개)
export const createGroup = async (body: GroupCreateRequest): Promise<GroupDetail> => {
  const res = await apiClient.post<GroupDetail>('/groups', body)
  return res.data
}

// 내 그룹 (최근에 들어간 순)
export const getMyGroups = async (signal?: AbortSignal): Promise<MyGroup[]> => {
  const res = await apiClient.get<{ groups: MyGroup[] }>('/groups/me', { signal })
  return res.data.groups
}

// 공개 그룹 (최신순, query는 이름 검색)
export const getPublicGroups = async (
  { query, cursor }: { query?: string; cursor?: string },
  signal?: AbortSignal,
): Promise<GroupListResponse> => {
  const res = await apiClient.get<GroupListResponse>('/groups', {
    params: { query: query || undefined, cursor, limit: PUBLIC_PAGE_SIZE },
    signal,
  })
  return res.data
}

// 그룹 상세 / 403 FORBIDDEN: 없는 그룹, 멤버가 아닌 비공개 그룹
export const getGroup = async (groupId: string, signal?: AbortSignal): Promise<GroupDetail> => {
  const res = await apiClient.get<GroupDetail>(groupPath(groupId), { signal })
  return res.data
}

// 초대 코드로 참여 (대소문자·앞뒤 공백은 서버가 무시)
// 400 INVALID_INVITE_CODE / 409 ALREADY_GROUP_MEMBER·GROUP_FULL·GROUP_JOIN_LIMIT_EXCEEDED
export const joinByInviteCode = async (inviteCode: string): Promise<GroupDetail> => {
  const res = await apiClient.post<GroupDetail>('/groups/join', { inviteCode })
  return res.data
}

// 공개 그룹 바로 참여
export const joinPublicGroup = async (groupId: string): Promise<GroupDetail> => {
  const res = await apiClient.post<GroupDetail>(`${groupPath(groupId)}/join`)
  return res.data
}

// 그룹 나가기 (방장이 나가면 가장 먼저 들어온 멤버가 방장, 아무도 없으면 그룹 삭제)
export const leaveGroup = async (groupId: string): Promise<void> => {
  await apiClient.delete(`${groupPath(groupId)}/members/me`)
}

// ── 방장만 ──

// 멤버 내보내기
export const kickMember = async (groupId: string, userId: string): Promise<void> => {
  await apiClient.delete(`${groupPath(groupId)}/members/${encodeURIComponent(userId)}`)
}

// 방장 넘기기 → 바뀐 그룹 상세
export const changeGroupOwner = async (groupId: string, userId: string): Promise<GroupDetail> => {
  const res = await apiClient.patch<GroupDetail>(`${groupPath(groupId)}/owner`, { userId })
  return res.data
}

// 그룹 수정 → 바뀐 그룹 상세
export const updateGroup = async (groupId: string, body: GroupUpdateRequest): Promise<GroupDetail> => {
  const res = await apiClient.patch<GroupDetail>(groupPath(groupId), body)
  return res.data
}

// 초대 코드 새로 받기 (이전 코드는 바로 못 씀)
export const regenerateInviteCode = async (groupId: string): Promise<string> => {
  const res = await apiClient.post<{ inviteCode: string }>(`${groupPath(groupId)}/invite-code`)
  return res.data.inviteCode
}

// 그룹 삭제 (멤버도 함께 지워짐)
export const deleteGroup = async (groupId: string): Promise<void> => {
  await apiClient.delete(groupPath(groupId))
}

// 볼 권한이 없는 그룹인지 (없어졌거나, 비공개인데 멤버가 아니거나, 내보내진 경우)
export const isForbidden = (error: unknown) => axios.isAxiosError(error) && error.response?.status === 403
