import { useCallback, useRef, useState } from 'react'
import { type QueryClient, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/authStore'
import {
  changeGroupOwner,
  createGroup,
  deleteGroup,
  getGroup,
  getMyGroups,
  getPublicGroups,
  joinByInviteCode,
  joinPublicGroup,
  kickMember,
  leaveGroup,
  regenerateInviteCode,
  updateGroup,
} from '@/features/group/api'
import type { GroupCreateRequest, GroupDetail, GroupUpdateRequest } from '@/features/group/types'

// 모든 키 끝에 사용자 ID를 넣어, 다른 계정의 그룹이 섞이지 않게 함
export const GROUPS_KEY = ['groups']
const myGroupsKey = (userId: string | undefined) => [...GROUPS_KEY, 'mine', userId]
const publicGroupsKey = (query: string, userId: string | undefined) => [...GROUPS_KEY, 'public', query, userId]
const groupKey = (groupId: string, userId: string | undefined) => [...GROUPS_KEY, 'detail', groupId, userId]

// 요청을 보낸 순간의 계정 (응답이 늦게 와도 그 계정의 캐시에만 반영)
const currentUserId = () => useAuthStore.getState().user?.id

// 그룹 목록(내 그룹, 공개 그룹)은 참여·나가기 등으로 바뀌므로 다시 받음
const refreshGroupLists = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: [...GROUPS_KEY, 'mine'] }),
    queryClient.invalidateQueries({ queryKey: [...GROUPS_KEY, 'public'] }),
  ])

// 바뀐 그룹 상세(응답)를 캐시에 넣고 목록은 다시 받음
const applyGroupDetail = async (queryClient: QueryClient, userId: string | undefined, detail: GroupDetail) => {
  const key = groupKey(detail.groupId, userId)
  // 진행 중인 상세 조회가 늦게 끝나 바뀌기 전 내용으로 덮어쓰지 않게 먼저 취소함
  await queryClient.cancelQueries({ queryKey: key })
  queryClient.setQueryData(key, detail)
  void refreshGroupLists(queryClient)
}

// 그룹에서 빠졌을 때(나가기·삭제): 상세 캐시를 지우고 목록은 다시 받음
const forgetGroup = (queryClient: QueryClient, userId: string | undefined, groupId: string) => {
  queryClient.removeQueries({ queryKey: groupKey(groupId, userId) })
  void refreshGroupLists(queryClient)
}

// 연타 막기: 앞의 요청이 끝나기 전에는 다음 요청을 보내지 않음
// (isPending은 다시 그려진 뒤에야 true가 돼서, 같은 순간 두 번 누르면 둘 다 지나감)
export const useRunOnce = () => {
  const busyRef = useRef(false)
  const [busy, setBusy] = useState(false)
  // 성공하면 true, 실패했거나 다른 작업이 진행 중이라 실행하지 않았으면 false
  const run = useCallback(async (task: () => Promise<unknown>): Promise<boolean> => {
    if (busyRef.current) return false
    busyRef.current = true
    setBusy(true)
    try {
      await task()
      return true
    } catch {
      // 오류 문구는 각 mutation의 error로 보여 줌
      return false
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }, [])
  return { run, busy }
}

// ── 조회 ──

export const useMyGroups = () => {
  const userId = useAuthStore((state) => state.user?.id)
  return useQuery({
    queryKey: myGroupsKey(userId),
    queryFn: ({ signal }) => getMyGroups(signal),
    enabled: !!userId,
  })
}

// 공개 그룹 (검색어가 바뀌면 처음 페이지부터, [더 보기]로 다음 페이지)
export const usePublicGroups = (query: string) => {
  const userId = useAuthStore((state) => state.user?.id)
  return useInfiniteQuery({
    queryKey: publicGroupsKey(query, userId),
    queryFn: ({ pageParam, signal }) => getPublicGroups({ query, cursor: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: !!userId,
  })
}

export const useGroup = (groupId: string) => {
  const userId = useAuthStore((state) => state.user?.id)
  return useQuery({
    queryKey: groupKey(groupId, userId),
    queryFn: ({ signal }) => getGroup(groupId, signal),
    enabled: !!userId && !!groupId,
    // 403(없는 그룹, 볼 수 없는 그룹)은 다시 시도해도 같아서 바로 안내
    retry: (failureCount, error) =>
      (error as { response?: { status?: number } }).response?.status !== 403 && failureCount < 2,
  })
}

// ── 참여·나가기 ──

export const useCreateGroup = () => {
  const queryClient = useQueryClient()
  return useMutation({
    onMutate: () => ({ userId: currentUserId() }),
    mutationFn: (body: GroupCreateRequest) => createGroup(body),
    onSuccess: (detail, _body, context) => applyGroupDetail(queryClient, context?.userId, detail),
  })
}

export const useJoinByInviteCode = () => {
  const queryClient = useQueryClient()
  return useMutation({
    onMutate: () => ({ userId: currentUserId() }),
    mutationFn: (inviteCode: string) => joinByInviteCode(inviteCode),
    onSuccess: (detail, _code, context) => applyGroupDetail(queryClient, context?.userId, detail),
  })
}

export const useJoinPublicGroup = () => {
  const queryClient = useQueryClient()
  return useMutation({
    onMutate: () => ({ userId: currentUserId() }),
    mutationFn: (groupId: string) => joinPublicGroup(groupId),
    onSuccess: (detail, _groupId, context) => applyGroupDetail(queryClient, context?.userId, detail),
  })
}

export const useLeaveGroup = () => {
  const queryClient = useQueryClient()
  return useMutation({
    onMutate: () => ({ userId: currentUserId() }),
    mutationFn: (groupId: string) => leaveGroup(groupId),
    onSuccess: (_data, groupId, context) => forgetGroup(queryClient, context?.userId, groupId),
  })
}

// ── 방장만 ──

export const useUpdateGroup = () => {
  const queryClient = useQueryClient()
  return useMutation({
    onMutate: () => ({ userId: currentUserId() }),
    mutationFn: ({ groupId, body }: { groupId: string; body: GroupUpdateRequest }) => updateGroup(groupId, body),
    onSuccess: (detail, _vars, context) => applyGroupDetail(queryClient, context?.userId, detail),
  })
}

export const useChangeGroupOwner = () => {
  const queryClient = useQueryClient()
  return useMutation({
    onMutate: () => ({ userId: currentUserId() }),
    mutationFn: ({ groupId, userId }: { groupId: string; userId: string }) => changeGroupOwner(groupId, userId),
    onSuccess: (detail, _vars, context) => applyGroupDetail(queryClient, context?.userId, detail),
  })
}

// 내보내기는 응답이 없어서, 캐시에서 그 멤버를 먼저 빼고 상세를 다시 받음
// (다시 받기가 실패해도 내보내기는 이미 끝났으니 화면에는 빠진 상태로 둠)
export const useKickMember = () => {
  const queryClient = useQueryClient()
  return useMutation({
    onMutate: () => ({ userId: currentUserId() }),
    mutationFn: ({ groupId, userId }: { groupId: string; userId: string }) => kickMember(groupId, userId),
    onSuccess: async (_data, { groupId, userId: kickedId }, context) => {
      const key = groupKey(groupId, context?.userId)
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData<GroupDetail>(key, (old) => {
        if (!old?.members?.some((member) => member.userId === kickedId)) return old
        return {
          ...old,
          members: old.members.filter((member) => member.userId !== kickedId),
          memberCount: old.memberCount - 1,
        }
      })
      void queryClient.invalidateQueries({ queryKey: key })
      void refreshGroupLists(queryClient)
    },
  })
}

export const useRegenerateInviteCode = () => {
  const queryClient = useQueryClient()
  return useMutation({
    onMutate: () => ({ userId: currentUserId() }),
    mutationFn: (groupId: string) => regenerateInviteCode(groupId),
    onSuccess: async (inviteCode, groupId, context) => {
      const key = groupKey(groupId, context?.userId)
      // 진행 중이던 조회가 옛 코드로 덮어쓰지 않게 취소하고 새 코드를 넣은 뒤,
      // 취소된 조회에 있었을 다른 변경도 놓치지 않게 다시 받음
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData<GroupDetail>(key, (old) => old && { ...old, inviteCode })
      void queryClient.invalidateQueries({ queryKey: key })
    },
  })
}

export const useDeleteGroup = () => {
  const queryClient = useQueryClient()
  return useMutation({
    onMutate: () => ({ userId: currentUserId() }),
    mutationFn: (groupId: string) => deleteGroup(groupId),
    onSuccess: (_data, groupId, context) => forgetGroup(queryClient, context?.userId, groupId),
  })
}
