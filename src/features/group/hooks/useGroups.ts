import { useCallback, useRef, useState } from 'react'
import { type InfiniteData, type QueryClient, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/authStore'
import { useToday } from '@/features/question/hooks/useToday'
import {
  changeGroupOwner,
  createGroup,
  deleteGroup,
  getGroup,
  getGroupAttendance,
  getGroupFeed,
  getGroupRankings,
  getMyGroups,
  getPublicGroups,
  isForbidden,
  joinByInviteCode,
  joinPublicGroup,
  kickMember,
  leaveGroup,
  pokeMember,
  regenerateInviteCode,
  setFeedReaction,
  updateGroup,
} from '@/features/group/api'
import type {
  FeedReaction,
  GroupAttendance,
  GroupCreateRequest,
  GroupDetail,
  GroupFeedPage,
  GroupUpdateRequest,
  RankingWeek,
} from '@/features/group/types'
import { getApiErrorCode } from '@/utils/apiError'

// 모든 키 끝에 사용자 ID를 넣어, 다른 계정의 그룹이 섞이지 않게 함
export const GROUPS_KEY = ['groups']
const myGroupsKey = (userId: string | undefined) => [...GROUPS_KEY, 'mine', userId]
const publicGroupsKey = (query: string, userId: string | undefined) => [...GROUPS_KEY, 'public', query, userId]
const groupKey = (groupId: string, userId: string | undefined) => [...GROUPS_KEY, 'detail', groupId, userId]
// 출석판: 그룹마다 따로 (계정 상관없이 한 그룹의 출석판을 한 번에 지우거나 다시 받을 때는 앞부분만 씀)
const attendancePrefix = (groupId: string) => [...GROUPS_KEY, 'attendance', groupId]
// 날짜도 키에 넣어, 화면을 켜 둔 채 자정이 지나면 새 날짜의 출석판을 따로 받음
const attendanceKey = (groupId: string, userId: string | undefined, today: string) => [
  ...attendancePrefix(groupId),
  userId,
  today,
]
// 출석판의 "오늘"은 서버가 한국 시간으로 정함
const ATTENDANCE_TIME_ZONE = 'Asia/Seoul'
// 활동 피드 (그룹마다, 계정마다)
const feedPrefix = (groupId: string) => [...GROUPS_KEY, 'feed', groupId]
const feedKey = (groupId: string, userId: string | undefined) => [...feedPrefix(groupId), userId]
// 순위: 멤버·순위 참여 설정이 바뀌면 다시 받음. "이번 주"는 날짜가 바뀌면 달라져서 날짜도 넣음
const RANKINGS_KEY = [...GROUPS_KEY, 'rankings']
const rankingsKey = (week: RankingWeek, userId: string | undefined, today: string) => [
  ...RANKINGS_KEY,
  week,
  userId,
  today,
]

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
  // 방장이 바뀌었을 수 있어서 출석판의 방장 표시도 다시 받음
  void queryClient.invalidateQueries({ queryKey: attendancePrefix(detail.groupId) })
  // 멤버 수·순위 참여 설정이 바뀌었을 수 있음
  void queryClient.invalidateQueries({ queryKey: RANKINGS_KEY })
  void refreshGroupLists(queryClient)
}

// 그룹에서 빠졌을 때(나가기·삭제): 상세 캐시를 지우고 목록은 다시 받음
const forgetGroup = (queryClient: QueryClient, userId: string | undefined, groupId: string) => {
  queryClient.removeQueries({ queryKey: groupKey(groupId, userId) })
  queryClient.removeQueries({ queryKey: attendancePrefix(groupId) })
  queryClient.removeQueries({ queryKey: feedPrefix(groupId) })
  void queryClient.invalidateQueries({ queryKey: RANKINGS_KEY })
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
    retry: (failureCount, error) => !isForbidden(error) && failureCount < 2,
  })
}

// ── 출석판·콕 찌르기 ──

// 오늘 출석판과 그룹 스트릭 (멤버일 때만 받음)
export const useGroupAttendance = (groupId: string, enabled: boolean) => {
  const userId = useAuthStore((state) => state.user?.id)
  const today = useToday(ATTENDANCE_TIME_ZONE)
  return useQuery({
    queryKey: attendanceKey(groupId, userId, today),
    queryFn: ({ signal }) => getGroupAttendance(groupId, signal),
    enabled: enabled && !!userId && !!groupId,
    retry: (failureCount, error) => !isForbidden(error) && failureCount < 2,
  })
}

// 출석판에서 그 멤버를 "찔렀어요"로 표시
const markPoked = (queryClient: QueryClient, key: unknown[], targetId: string) =>
  queryClient.setQueryData<GroupAttendance>(
    key,
    (old) =>
      old && {
        ...old,
        members: old.members.map((member) => (member.userId === targetId ? { ...member, pokedByMeToday: true } : member)),
      },
  )

// 콕 찌르기: 성공하면 그 멤버를 "찔렀어요"로 바꿈
// 409 ALREADY_POKED_TODAY(다른 그룹에서 이미 찌른 경우 등)도 찌른 상태로 맞추고,
// POKE_TARGET_ALREADY_LEARNED면 그사이 공부를 마친 것이니 출석판을 다시 받음
// 표시는 찌르기를 시작한 날짜의 출석판에만 함 (자정 직전에 찌른 응답이 늦게 와도 다음 날 버튼을 끄지 않게)
export const usePokeMember = () => {
  const queryClient = useQueryClient()
  const today = useToday(ATTENDANCE_TIME_ZONE)

  // 진행 중이던 조회가 표시를 덮어쓰지 않게 취소하고 표시한 뒤,
  // 취소된 조회에 있던 다른 변경(내보낸 멤버 등)도 놓치지 않게 다시 받음
  const markAndRefresh = async (groupId: string, key: unknown[], targetId: string) => {
    await queryClient.cancelQueries({ queryKey: key })
    markPoked(queryClient, key, targetId)
    void queryClient.invalidateQueries({ queryKey: attendancePrefix(groupId) })
  }

  return useMutation({
    onMutate: () => ({ userId: currentUserId(), today }),
    mutationFn: ({ groupId, userId }: { groupId: string; userId: string }) => pokeMember(groupId, userId),
    onSuccess: async (_data, { groupId, userId: targetId }, context) => {
      await markAndRefresh(groupId, attendanceKey(groupId, context?.userId, context?.today ?? today), targetId)
    },
    onError: async (error, { groupId, userId: targetId }, context) => {
      const code = getApiErrorCode(error)
      if (code === 'ALREADY_POKED_TODAY') {
        await markAndRefresh(groupId, attendanceKey(groupId, context?.userId, context?.today ?? today), targetId)
      } else if (code === 'POKE_TARGET_ALREADY_LEARNED') {
        void queryClient.invalidateQueries({ queryKey: attendancePrefix(groupId) })
      }
    },
  })
}

// ── 활동 피드·응원 리액션 ──

// 활동 피드 (멤버일 때만 받음, [더 보기]로 다음 페이지)
export const useGroupFeed = (groupId: string, enabled: boolean) => {
  const userId = useAuthStore((state) => state.user?.id)
  return useInfiniteQuery({
    queryKey: feedKey(groupId, userId),
    queryFn: ({ pageParam, signal }) => getGroupFeed(groupId, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: enabled && !!userId && !!groupId,
    retry: (failureCount, error) => !isForbidden(error) && failureCount < 2,
  })
}

// 응원 리액션 켜기·끄기: 응답(그 소식의 리액션 상태)을 그 소식에만 넣음
// 같은 소식의 리액션은 화면에서 한 번에 하나씩만 보내서, 늦게 온 응답이 새 상태를 덮어쓰지 않음
export const useToggleReaction = () => {
  const queryClient = useQueryClient()
  return useMutation({
    onMutate: () => ({ userId: currentUserId() }),
    mutationFn: ({ groupId, feedId, emoji, on }: { groupId: string; feedId: string; emoji: FeedReaction; on: boolean }) =>
      setFeedReaction(groupId, feedId, emoji, on),
    onSuccess: async (result, { groupId }, context) => {
      const key = feedKey(groupId, context?.userId)
      // 진행 중이던 피드 조회가 옛 리액션으로 덮어쓰지 않게 취소하고, 취소했다면 반영 뒤 다시 받음
      const wasFetching = queryClient.isFetching({ queryKey: key }) > 0
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData<InfiniteData<GroupFeedPage>>(
        key,
        (old) =>
          old && {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.feedId === result.feedId
                  ? { ...item, reactions: result.reactions, myReactions: result.myReactions }
                  : item,
              ),
            })),
          },
      )
      if (wasFetching) void queryClient.invalidateQueries({ queryKey: key })
    },
    onError: (error, { groupId }) => {
      // 그사이 지워진 소식(30일 지남)이거나 그룹에서 빠졌으면 피드를 다시 받음
      if (isForbidden(error)) void queryClient.invalidateQueries({ queryKey: feedPrefix(groupId) })
    },
  })
}

// ── 그룹 간 주간 순위 ──

export const useGroupRankings = (week: RankingWeek) => {
  const userId = useAuthStore((state) => state.user?.id)
  const today = useToday(ATTENDANCE_TIME_ZONE)
  return useQuery({
    queryKey: rankingsKey(week, userId, today),
    queryFn: ({ signal }) => getGroupRankings(week, signal),
    enabled: !!userId,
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
      void queryClient.invalidateQueries({ queryKey: attendancePrefix(groupId) })
      void queryClient.invalidateQueries({ queryKey: RANKINGS_KEY })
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
