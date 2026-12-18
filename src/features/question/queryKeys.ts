// 오늘의 질문 캐시 키
// 오늘의 질문 응답에는 답변 여부·피드백 상태·학습 완료 여부가 들어 있어서, 답변 쪽에서도 이 키로 캐시를 고치거나 새로 받음
// TODAY_QUESTION_KEY만 쓰면 모든 사용자·날짜의 오늘의 질문을 가리키고, 뒤에 사용자 ID·날짜를 붙이면 그 질문 하나를 가리킴
export const TODAY_QUESTION_KEY = ['questions', 'today'] as const

export const todayQuestionKey = (userId: string | undefined, today: string) => [...TODAY_QUESTION_KEY, userId, today] as const
