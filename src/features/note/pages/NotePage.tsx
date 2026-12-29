import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import FormError from '@/components/common/FormError'
import Markdown from '@/components/common/Markdown'
import Spinner from '@/components/common/Spinner'
import { Button } from '@/components/ui/button'
import { useNote, useRegenerateNote } from '@/features/note/hooks/useNote'
import { getApiErrorCode, getApiErrorMessage } from '@/utils/apiError'

// 학습 노트 화면 (/notes/:answerId)
// 학습을 완료하면 서버가 AI로 노트를 만들기 시작하므로, 만드는 중 → 완성 / 실패 상태를 차례로 보여 줌
const NotePage = () => {
  const { answerId = '' } = useParams()
  const navigate = useNavigate()
  // key가 'default'면 이 앱 안에서 이동해 온 게 아니라 주소로 바로 연 화면
  const location = useLocation()
  const { data: note, isPending, isError, error, refetch } = useNote(answerId)
  const regenerate = useRegenerateNote(answerId)

  const errorCode = isError ? getApiErrorCode(error) : undefined
  // 남의 답변이거나 없는·삭제된 답변 (서버가 403 FORBIDDEN으로 똑같이 막음)
  // 보여 줄 것이 없으므로 홈으로 보냄
  // 이미 받아 둔 노트가 있어도 확인함: 만드는 중에 다른 화면에서 답변을 지우면 다음 확인이 403이 되는데,
  // 받아 둔 노트(PENDING) 때문에 "만드는 중" 화면이 끝없이 남지 않게
  if (errorCode === 'FORBIDDEN') return <Navigate to="/home" replace />

  // 내 답변이지만 노트가 없음: 학습 완료 전이거나, 노트 기능이 생기기 전에 완료한 답변
  const notFound = !note && errorCode === 'NOTE_NOT_FOUND'
  // 오류 안내는 보여 줄 노트가 없을 때만 (만드는 중에 확인 요청 한 번이 실패해도 화면은 그대로 두고 다음 확인을 기다림)
  const showsError = isError && !note && !notFound

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        {/* 오늘의 질문·학습 기록 두 곳에서 들어오므로 온 곳으로 돌아감
            (주소를 직접 열어 이전 화면이 없으면 홈으로) */}
        <button
          type="button"
          className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground"
          onClick={() => (location.key === 'default' ? navigate('/home') : navigate(-1))}
        >
          ← 뒤로
        </button>
        <h1 className="mt-4 text-2xl font-semibold">학습 노트</h1>
      </header>

      {isPending && <p className="text-sm text-muted-foreground">노트를 불러오는 중…</p>}

      {notFound && (
        <p className="text-sm text-muted-foreground">
          이 답변에는 학습 노트가 없어요. 학습을 완료하면 노트가 만들어져요.
        </p>
      )}

      {showsError && <ErrorRetry error={error} onRetry={() => void refetch()} />}

      {/* 만드는 중: 서버가 완성할 때까지 몇 초마다 다시 확인함 */}
      {note?.status === 'PENDING' && (
        <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner />
          AI가 오늘 학습한 내용을 노트로 정리하고 있어요. 잠시만 기다려 주세요.
        </div>
      )}

      {note?.status === 'FAILED' && (
        <div className="grid gap-2 text-sm">
          <p className="font-medium">노트를 만들지 못했어요.</p>
          <p className="text-muted-foreground">학습 완료와 연속 학습은 그대로예요. 다시 만들어 볼까요?</p>
          <FormError message={regenerate.error ? getApiErrorMessage(regenerate.error) : null} />
          {/* 화면 낭독기용 진행 안내 (스피너는 낭독기에서 숨김) */}
          <p role="status" className="sr-only">
            {regenerate.isPending ? '노트를 다시 만들도록 요청하고 있어요.' : ''}
          </p>
          <Button
            type="button"
            className="mt-1 w-fit"
            disabled={regenerate.isPending}
            onClick={() => regenerate.mutate()}
          >
            {regenerate.isPending ? (
              <>
                <Spinner />
                요청 중…
              </>
            ) : (
              '다시 만들기'
            )}
          </Button>
        </div>
      )}

      {/* AI가 만든 마크다운 노트 (이미지는 불러오지 않고 링크로 바꿔 보여 줌) */}
      {note?.status === 'COMPLETED' && note.content && (
        <article>
          <Markdown>{note.content}</Markdown>
        </article>
      )}
    </main>
  )
}

export default NotePage
