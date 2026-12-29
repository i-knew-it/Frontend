import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ChatBubble from '@/features/chat/components/ChatBubble'
import Spinner from '@/components/common/Spinner'
import FeedbackFailed from '@/features/answer/components/FeedbackFailed'
import FeedbackItemList from '@/features/answer/components/FeedbackItemList'
import HighlightedAnswer from '@/features/answer/components/HighlightedAnswer'
import LearningComplete from '@/features/answer/components/LearningComplete'
import AnswerForm from '@/features/answer/components/AnswerForm'
import AnswerEditForm from '@/features/answer/components/AnswerEditForm'
import ErrorRetry from '@/components/common/ErrorRetry'
import QuestionMeta from '@/features/question/components/QuestionMeta'
import { useAnswerFeedback } from '@/features/answer/hooks/useAnswerFeedback'
import { useChatContextStore } from '@/features/chat/chatContextStore'
import { useTodayQuestion } from '@/features/question/hooks/useTodayQuestion'
import { formatDate } from '@/features/question/date'

// 오늘의 질문 대화 화면 (/question)
// 질문(AI) → 내 답변 → AI 피드백 순서로 대화처럼 이어짐. 다시 들어와도 서버 데이터로 같은 모습이 됨
const TodayQuestionPage = () => {
  const { data: question, isPending, isError, error, refetch } = useTodayQuestion()
  // 방금 보낸 답변 (서버에서 원문을 받아 오기 전에 바로 보여 주는 용도)
  // 답변 ID와 함께 보관해서, 서버가 알려 주는 오늘의 답변과 같을 때만 보여 줌 (날짜가 바뀌어도 이전 답변이 섞이지 않음)
  const [sentAnswer, setSentAnswer] = useState<{ answerId: string; content: string } | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const setChatAnswerId = useChatContextStore((state) => state.setAnswerId)
  const setHasBottomInput = useChatContextStore((state) => state.setHasBottomInput)

  const answerId = question?.answered ? (question.answerId ?? '') : ''
  const {
    data: feedback,
    isError: isFeedbackError,
    error: feedbackError,
    refetch: refetchFeedback,
  } = useAnswerFeedback(answerId)

  const sentContent = sentAnswer && sentAnswer.answerId === question?.answerId ? sentAnswer.content : null
  const myContent = feedback?.content ?? sentContent
  const feedbackStatus = feedback?.feedbackStatus

  // AI 피드백이 완료된 답변이 있으면 오른쪽 아래 AI 채팅 버튼이 이 답변을 맥락으로 대화하게 알려 둠 (서버가 피드백 완료 전에는 대화를 막음)
  // 화면을 떠나면 해제. 답변 입력창이 떠 있는 동안은 채팅 버튼이 입력창을 가리지 않게 위로 올림
  const chatAnswerId = feedback?.feedbackStatus === 'COMPLETED' ? feedback.answerId : null
  const showsAnswerForm = !!question && !question.answered

  // 답변 수정: 분석이 끝났거나 실패했고(분석 중에는 막음) 학습을 완료하기 전인 답변만 고칠 수 있음
  // 고치는 중인 답변 ID를 보관해서, 다른 날 답변으로 바뀌어도 수정창이 남아 있지 않게 함
  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null)
  const canEdit = !!feedback && feedbackStatus !== 'PENDING' && !feedback.learningCompleted
  const showsEditForm = canEdit && !!answerId && editingAnswerId === answerId

  useEffect(() => {
    setChatAnswerId(chatAnswerId)
    return () => setChatAnswerId(null)
  }, [chatAnswerId, setChatAnswerId])
  useEffect(() => {
    setHasBottomInput(showsAnswerForm || showsEditForm)
    return () => setHasBottomInput(false)
  }, [showsAnswerForm, showsEditForm, setHasBottomInput])

  // 새 말풍선이 생기면 맨 아래로 내려서 보여 줌
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [question?.answered, feedbackStatus, feedback?.learningCompleted])

  return (
    <main className="flex min-h-svh flex-col">
      <header className="px-6 pt-6 pb-3">
        <Link to="/home" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 홈
        </Link>
      </header>

      <div className="flex flex-1 flex-col gap-3 px-6 pb-24">
        {isPending && <p className="text-sm text-muted-foreground">질문을 불러오는 중…</p>}

        {isError && <ErrorRetry error={error} onRetry={() => void refetch()} />}

        {question && (
          <>
            <p className="text-center text-xs text-muted-foreground">{formatDate(question.assignedDate)}</p>

            {/* 오늘의 질문 */}
            <ChatBubble role="ai" className="grid gap-3">
              <QuestionMeta conceptTag={question.conceptTag} difficulty={question.difficulty} />
              <p className="text-base font-medium">{question.content}</p>
            </ChatBubble>

            {/* 내 답변: 분석이 끝나면 판정별 하이라이트 */}
            {question.answered && (
              <ChatBubble role="me">
                {myContent ? (
                  <HighlightedAnswer
                    content={myContent}
                    items={feedback?.feedbackStatus === 'COMPLETED' ? feedback.items : []}
                  />
                ) : (
                  <div className="h-4 w-40 animate-pulse rounded-full bg-primary-foreground/30" aria-label="불러오는 중" />
                )}
              </ChatBubble>
            )}

            {canEdit && !showsEditForm && (
              <button
                type="button"
                className="-mt-1 self-end text-xs text-muted-foreground underline underline-offset-4"
                onClick={() => setEditingAnswerId(answerId)}
              >
                답변 수정
              </button>
            )}

            {/* AI 피드백 */}
            {/* 처음 불러오기 실패, 또는 분석 중 확인이 계속 실패하는 경우 (완료·실패 화면은 그대로 둠) */}
            {question.answered && isFeedbackError && (!feedback || feedbackStatus === 'PENDING') && (
              <ChatBubble role="ai">
                <ErrorRetry error={feedbackError} onRetry={() => void refetchFeedback()} />
              </ChatBubble>
            )}

            {question.answered && !isFeedbackError && (!feedback || feedbackStatus === 'PENDING') && (
              <ChatBubble role="ai">
                <div aria-live="polite">
                  <div className="flex items-center gap-2 font-medium">
                    <Spinner />
                    AI가 답변을 분석하고 있어요
                  </div>
                  <p className="mt-2 text-muted-foreground">
                    맞게 설명한 부분과 빠뜨린 부분을 정리하고 있어요. 결과가 나오면 바로 보여 드릴게요.
                  </p>
                </div>
              </ChatBubble>
            )}

            {feedback && feedbackStatus === 'FAILED' && (
              <ChatBubble role="ai">
                <FeedbackFailed answerId={feedback.answerId} reason={feedback.errorMessage} />
              </ChatBubble>
            )}

            {feedback && feedbackStatus === 'COMPLETED' && (
              <>
                <ChatBubble role="ai" className="w-full">
                  <FeedbackItemList items={feedback.items} />
                </ChatBubble>
                <ChatBubble role="ai">
                  <LearningComplete answerId={feedback.answerId} learningCompleted={feedback.learningCompleted} />
                </ChatBubble>
              </>
            )}
          </>
        )}

        <div ref={bottomRef} />
      </div>

      {/* 아래 입력창: 답변 전에만 보임. 답변 후 궁금한 점은 오른쪽 아래 AI 채팅 버튼으로 물어봄 */}
      {question && !question.answered && (
        <div className="sticky bottom-0 bg-background px-6 pt-3 pb-6">
          {/* 질문이 바뀌면(다음 날) 쓰던 답변이 새 질문 아래 남지 않도록 질문 ID로 새로 그림 */}
          <AnswerForm
            key={question.id}
            questionId={question.id}
            assignedDate={question.assignedDate}
            onSubmitted={setSentAnswer}
          />
        </div>
      )}

      {/* 답변 수정 입력창: 수정하면 분석 중 화면으로 돌아가고 이 창은 닫힘 */}
      {showsEditForm && feedback && (
        <div className="sticky bottom-0 bg-background px-6 pt-3 pb-6">
          <AnswerEditForm
            key={feedback.answerId}
            answerId={feedback.answerId}
            initialContent={feedback.content}
            onClose={() => setEditingAnswerId(null)}
          />
        </div>
      )}
    </main>
  )
}

export default TodayQuestionPage
