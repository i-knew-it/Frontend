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
  // 그룹 간 순위 참여 여부 (방장이 관리 화면에서 바꿈)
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

// ── 출석판 (GET /groups/{groupId}/attendance, 멤버만) ──

// 그룹 스트릭: 멤버 절반 이상(올림)이 공부한 날이 며칠 연속인지
// 오늘을 아직 못 채웠으면 어제까지 센 값
export interface GroupStreak {
  current: number
  // 오늘 공부한 멤버 수 / 오늘 채워야 하는 수
  todayLearned: number
  todayRequired: number
  todayAchieved: boolean
}

// 출석판 멤버 한 명
export interface AttendanceMember {
  userId: string
  nickname: string
  profileImageUrl: string | null
  role: GroupRole
  // 한국 시간 오늘 공부를 마쳤는지
  learnedToday: boolean
  // 개인 스트릭 (/users/me와 같은 값)
  currentStreak: number
  // 내가 오늘 이 멤버를 찔렀는지 (나 자신은 false)
  pokedByMeToday: boolean
}

export interface GroupAttendance {
  groupId: string
  // 한국 시간 오늘 (YYYY-MM-DD)
  today: string
  groupStreak: GroupStreak
  members: AttendanceMember[]
}

// ── 활동 피드 (GET /groups/{groupId}/feed, 멤버만, 30일 보관) ──

// LEARNED 학습 완료 / STREAK_MILESTONE 개인 스트릭 달성 / GROUP_STREAK_MILESTONE 그룹 스트릭 달성 /
// WEEKLY_RANK 지난주 그룹 순위 10위 안
export type GroupFeedType = 'LEARNED' | 'STREAK_MILESTONE' | 'GROUP_STREAK_MILESTONE' | 'WEEKLY_RANK'

// 응원 리액션: 👏 CLAP, 🔥 FIRE, 💪 MUSCLE
export type FeedReaction = 'CLAP' | 'FIRE' | 'MUSCLE'

// 소식을 만든 멤버 (그룹 스트릭·순위 소식은 null)
export interface FeedActor {
  userId: string
  nickname: string
  profileImageUrl: string | null
}

// 리액션 상태 (종류별 수와 내가 누른 종류)
export interface FeedReactions {
  reactions: Partial<Record<FeedReaction, number>>
  myReactions: FeedReaction[]
}

export interface GroupFeedItem extends FeedReactions {
  feedId: string
  // 모르는 종류가 와도 화면이 깨지지 않게 string도 받음
  type: GroupFeedType | (string & {})
  actor: FeedActor | null
  // 학습 완료 소식만
  conceptTag: string | null
  // 스트릭 달성 소식만
  streak: number | null
  // 지난주 순위 소식만
  rank: number | null
  createdAt: string
}

// 최신순 한 페이지 (마지막 페이지면 nextCursor가 null)
export interface GroupFeedPage {
  items: GroupFeedItem[]
  nextCursor: string | null
}

// 리액션을 켜거나 끈 뒤 그 소식의 리액션 상태
export interface ReactionResponse extends FeedReactions {
  feedId: string
}

// ── 그룹 간 주간 순위 (GET /groups/rankings) ──

// current: 이번 주 월요일~오늘 / last: 지난주
export type RankingWeek = 'current' | 'last'

// RANKED 순위에 듦 / NOT_ENOUGH_MEMBERS 활동 멤버 3명 미만 / RANKING_DISABLED 방장이 순위 참여를 끔 /
// NO_RECORD 그 주 기록 없음
export type GroupRankingStatus = 'RANKED' | 'NOT_ENOUGH_MEMBERS' | 'RANKING_DISABLED' | 'NO_RECORD'

// 순위 한 줄. participationRate는 0~1 (학습한 칸 / 전체 칸)
// learnedSlots·totalSlots는 내가 멤버가 아닌 비공개 그룹이면 null
export interface GroupRankingItem {
  rank: number
  groupId: string
  name: string
  visibility: GroupVisibility
  memberCount: number
  participationRate: number
  learnedSlots: number | null
  totalSlots: number | null
  joined: boolean
}

// 내 그룹 하나. rank는 RANKED일 때만, 집계 값은 NO_RECORD가 아닐 때만 있음
export interface MyGroupRanking {
  groupId: string
  name: string
  status: GroupRankingStatus | (string & {})
  rank: number | null
  memberCount: number | null
  participationRate: number | null
  learnedSlots: number | null
  totalSlots: number | null
}

export interface GroupRankings {
  week: 'CURRENT' | 'LAST'
  // YYYY-MM-DD (월요일~일요일), asOf는 어느 날까지 센 값인지
  weekStart: string
  weekEnd: string
  asOf: string
  // 지난주 순위가 확정됐는지 (이번 주는 항상 false)
  finalized: boolean
  // 상위 50개 (참여율이 같으면 공동 순위)
  items: GroupRankingItem[]
  myGroups: MyGroupRanking[]
}
