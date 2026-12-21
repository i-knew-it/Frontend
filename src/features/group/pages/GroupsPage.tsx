import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Input } from '@/components/ui/input'
import { cn } from 'cn'
import { GROUP_RULES } from '@/features/group/api'
import GroupMeta from '@/features/group/components/GroupMeta'
import { useMyGroups, usePublicGroups } from '@/features/group/hooks/useGroups'

const cardClass = 'grid gap-2 rounded-3xl border border-border p-5 hover:bg-muted'

// 스터디 그룹 (/groups): 내 그룹, 만들기·초대 코드 참여, 공개 그룹 검색
const GroupsPage = () => {
  const myGroups = useMyGroups()
  // 입력 중인 검색어와 실제로 검색한 검색어를 나눔 (글자마다 요청하지 않고 [검색]을 눌렀을 때만)
  const [input, setInput] = useState('')
  const [query, setQuery] = useState('')
  const publicGroups = usePublicGroups(query)
  const groups = publicGroups.data?.pages.flatMap((page) => page.items) ?? []

  const handleSearch = (event: FormEvent) => {
    event.preventDefault()
    setQuery(input.trim())
  }

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/home" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 홈
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">스터디 그룹</h1>
        <p className="mt-1 text-sm text-muted-foreground">함께 매일 한 문제씩 꾸준히 풀어요</p>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <Link to="/groups/new" className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
          그룹 만들기
        </Link>
        <Link to="/groups/join" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full')}>
          초대 코드로 참여
        </Link>
        <Link
          to="/groups/rankings"
          className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }), 'col-span-2 w-full')}
        >
          <span aria-hidden="true">🏆</span> 그룹 순위 보기
        </Link>
      </div>

      <section className="grid gap-3" aria-labelledby="my-groups-title">
        <h2 id="my-groups-title" className="font-semibold">
          내 그룹
          {myGroups.data && (
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {myGroups.data.length} / {GROUP_RULES.joinedMax}
            </span>
          )}
        </h2>
        {myGroups.isPending && <div className="h-24 animate-pulse rounded-3xl bg-muted" aria-label="불러오는 중" />}
        {myGroups.isError && !myGroups.data && (
          <ErrorRetry error={myGroups.error} onRetry={() => void myGroups.refetch()} />
        )}
        {myGroups.data?.length === 0 && (
          <p className="rounded-3xl bg-muted p-5 text-sm text-muted-foreground">
            아직 참여한 그룹이 없어요. 그룹을 만들거나 아래에서 공개 그룹을 찾아보세요.
          </p>
        )}
        {myGroups.data?.map((group) => (
          <Link key={group.groupId} to={`/groups/${group.groupId}`} className={cardClass}>
            <span className="font-medium">{group.name}</span>
            {group.notice && <span className="text-sm text-muted-foreground">📢 {group.notice}</span>}
            <GroupMeta
              visibility={group.visibility}
              memberCount={group.memberCount}
              maxMembers={group.maxMembers}
              role={group.role}
            />
          </Link>
        ))}
      </section>

      <section className="grid gap-3" aria-labelledby="public-groups-title">
        <h2 id="public-groups-title" className="font-semibold">
          공개 그룹 찾기
        </h2>
        <form role="search" className="flex gap-2" onSubmit={handleSearch}>
          <Input
            aria-label="그룹 이름 검색"
            placeholder="그룹 이름"
            value={input}
            maxLength={GROUP_RULES.searchMax}
            onChange={(event) => setInput(event.target.value)}
          />
          <Button type="submit" variant="outline">
            검색
          </Button>
        </form>

        {publicGroups.isPending && <div className="h-24 animate-pulse rounded-3xl bg-muted" aria-label="불러오는 중" />}
        {publicGroups.isError && !publicGroups.data && (
          <ErrorRetry error={publicGroups.error} onRetry={() => void publicGroups.refetch()} />
        )}
        {publicGroups.data && groups.length === 0 && (
          <p className="rounded-3xl bg-muted p-5 text-sm text-muted-foreground">
            {query ? `"${query}" 이름의 공개 그룹이 없어요.` : '아직 공개 그룹이 없어요. 첫 그룹을 만들어 보세요.'}
          </p>
        )}
        {groups.map((group) => (
          <Link key={group.groupId} to={`/groups/${group.groupId}`} className={cardClass}>
            <span className="flex items-center justify-between gap-2">
              <span className="font-medium">{group.name}</span>
              {group.joined && <span className="shrink-0 text-xs text-primary">참여 중</span>}
            </span>
            {group.description && (
              <span className="line-clamp-2 text-sm text-muted-foreground">{group.description}</span>
            )}
            <GroupMeta visibility={group.visibility} memberCount={group.memberCount} maxMembers={group.maxMembers} />
          </Link>
        ))}
        {/* 다음 페이지를 받다 실패하면 받아 둔 목록은 두고 다시 시도만 보여 줌 */}
        {publicGroups.isFetchNextPageError && (
          <ErrorRetry error={publicGroups.error} onRetry={() => void publicGroups.fetchNextPage()} />
        )}
        {publicGroups.hasNextPage && !publicGroups.isFetchNextPageError && (
          <Button
            type="button"
            variant="outline"
            disabled={publicGroups.isFetchingNextPage}
            onClick={() => void publicGroups.fetchNextPage()}
          >
            {publicGroups.isFetchingNextPage ? '불러오는 중…' : '더 보기'}
          </Button>
        )}
      </section>
    </main>
  )
}

export default GroupsPage
