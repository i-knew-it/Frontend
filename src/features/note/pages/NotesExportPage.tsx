import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import Markdown from '@/components/common/Markdown'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/features/auth/authStore'
import { formatDate } from '@/features/mypage/grass'
import { useExportedNotes } from '@/features/note/hooks/useNote'
import QuestionMeta from '@/features/question/components/QuestionMeta'
import { useToday } from '@/features/question/hooks/useToday'

// 학습 노트 PDF로 저장 (/notes/export)
// 완성된 노트를 모두 한 화면에 그린 뒤, 브라우저 인쇄 창에서 "PDF로 저장"을 고르게 함
// - PDF 라이브러리를 넣지 않아도 되고, 글자가 이미지가 아니라 글자로 저장돼서 검색·복사가 됨
// - 인쇄할 때는 버튼·안내를 숨기고(print:hidden), 노트마다 새 페이지에서 시작함
const NotesExportPage = () => {
  const { data: notes, isPending, isError, error, refetch } = useExportedNotes()
  const nickname = useAuthStore((state) => state.user?.nickname)
  const timezone = useAuthStore((state) => state.user?.timezone)
  const today = useToday(timezone)

  // 저장되는 PDF 파일 이름은 브라우저가 문서 제목으로 정함 → 이 화면에 있는 동안만 바꿔 둠
  useEffect(() => {
    const previous = document.title
    document.title = `아는 줄 알았어 학습 노트 ${today}`
    return () => {
      document.title = previous
    }
  }, [today])

  const hasNotes = !!notes && notes.length > 0

  return (
    <main className="grid gap-6 px-6 py-8 print:block print:p-0">
      <header className="grid gap-3 print:hidden">
        <Link to="/mypage" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 마이페이지
        </Link>
        <h1 className="text-2xl font-semibold">학습 노트 PDF로 저장</h1>
        <p className="text-sm text-muted-foreground">
          완성된 학습 노트를 날짜순으로 모았어요. [PDF로 저장]을 누른 뒤 인쇄 창의 대상(프린터)에서 &quot;PDF로
          저장&quot;을 고르세요.
        </p>
        <Button type="button" className="w-fit" disabled={!hasNotes} onClick={() => window.print()}>
          PDF로 저장
        </Button>
      </header>

      {isPending && <p className="text-sm text-muted-foreground">노트를 불러오는 중…</p>}

      {/* 받아 둔 노트가 있으면 다시 받기가 실패해도 그대로 보여 줌 */}
      {isError && !notes && <ErrorRetry error={error} onRetry={() => void refetch()} />}

      {notes && notes.length === 0 && (
        <p className="text-sm text-muted-foreground">
          아직 완성된 학습 노트가 없어요. 오늘의 질문으로 학습을 완료하면 노트가 만들어져요.
        </p>
      )}

      {hasNotes && (
        <div className="grid gap-10 print:block">
          {/* PDF 첫 장의 제목 (화면에는 위의 안내가 있으니 인쇄할 때만) */}
          <div className="hidden print:mb-6 print:block">
            <h1 className="text-2xl font-semibold">아는 줄 알았어 학습 노트</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {nickname && `${nickname} · `}
              {formatDate(notes[0].answeredDate)} ~ {formatDate(notes[notes.length - 1].answeredDate)} · 노트{' '}
              {notes.length}개
            </p>
          </div>

          {notes.map((note, index) => (
            <article
              key={note.answerId}
              // 두 번째 노트부터는 새 페이지에서 시작 (노트가 페이지 중간에서 시작해 잘리지 않게)
              className={`grid gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0 print:border-t-0 print:pt-0 ${
                index > 0 ? 'print:break-before-page' : ''
              }`}
            >
              {/* 제목·질문이 페이지 끝에 혼자 남고 본문만 다음 장으로 넘어가지 않게 묶음 */}
              <div className="grid gap-2 break-inside-avoid">
                <h2 className="text-lg font-semibold">{formatDate(note.answeredDate)}</h2>
                <QuestionMeta conceptTag={note.conceptTag} difficulty={note.difficulty} />
                <p className="rounded-2xl bg-muted px-4 py-3 text-sm font-medium print:bg-transparent print:px-0">
                  Q. {note.question}
                </p>
              </div>
              {/* 인쇄에는 가로 스크롤이 없어서, 넘치는 부분은 잘려 나감
                  - 긴 코드: 다음 줄로 넘김
                  - 넓은 표: 화면에서는 가로 스크롤 상자(block)지만, 인쇄할 때는 본문 폭에 맞춘 표로 되돌리고
                    열 너비를 고르게 나눈 뒤(table-fixed) 셀 안 긴 글자도 줄바꿈 */}
              <Markdown
                className={[
                  'print:prose-pre:whitespace-pre-wrap print:prose-pre:break-words',
                  'print:prose-table:table print:prose-table:w-full print:prose-table:table-fixed print:prose-table:overflow-visible',
                  'print:[&_td]:[overflow-wrap:anywhere] print:[&_th]:[overflow-wrap:anywhere]',
                ].join(' ')}
              >
                {note.content}
              </Markdown>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}

export default NotesExportPage
