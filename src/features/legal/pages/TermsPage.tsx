import { useLocation, useNavigate } from 'react-router-dom'

// 시행일 (약관을 바꾸면 이 날짜와 본문을 함께 고침)
const EFFECTIVE_DATE = '2026년 12월 14일'

interface TermsSection {
  title: string
  items: string[]
}

// 서비스가 실제로 하는 일(AI 채점·노트, 탈퇴 30일 유예 등)에 맞춘 약관
const SECTIONS: TermsSection[] = [
  {
    title: '제1조 (목적)',
    items: [
      '이 약관은 "아는 줄 알았어"(이하 "서비스")를 이용하는 데 필요한 서비스와 회원 사이의 권리, 의무, 책임을 정합니다.',
    ],
  },
  {
    title: '제2조 (서비스 내용)',
    items: [
      '서비스는 매일 개발 지식 질문을 보내고, 회원이 쓴 답변을 AI가 채점·피드백하며, 학습 노트와 스터디 카드를 만들어 줍니다.',
      'AI가 만든 채점, 피드백, 노트, 채팅 답변은 틀리거나 빠진 내용이 있을 수 있습니다. 학습 참고용으로만 이용해 주세요.',
      '서비스는 운영상 필요하면 기능을 바꾸거나 멈출 수 있으며, 중요한 변경은 미리 알립니다.',
    ],
  },
  {
    title: '제3조 (회원 가입과 계정)',
    items: [
      '회원은 이메일 인증을 거치거나 구글·카카오 계정으로 가입할 수 있습니다.',
      '회원은 자기 계정 정보를 안전하게 관리해야 하며, 다른 사람에게 계정을 빌려주거나 넘길 수 없습니다.',
    ],
  },
  {
    title: '제4조 (회원의 의무)',
    items: [
      '다른 사람의 개인정보, 비밀번호, API 키 같은 민감한 정보를 답변이나 채팅에 쓰지 않습니다.',
      '서비스를 비정상적으로 이용하거나(자동화된 대량 요청 등), 다른 회원이나 서비스 운영을 방해하지 않습니다.',
      '법령이나 공공질서에 어긋나는 내용, 다른 사람의 권리를 침해하는 내용을 올리지 않습니다.',
    ],
  },
  {
    title: '제5조 (개인정보와 데이터)',
    items: [
      '서비스는 이메일, 닉네임, 프로필 사진, 학습 설정, 답변과 학습 기록을 서비스 제공에 필요한 범위에서만 저장하고 이용합니다.',
      '답변 채점, 노트 만들기, AI 채팅을 위해 답변과 대화 내용이 AI 모델 제공 업체에 전송될 수 있습니다.',
      '알림을 허용하면 알림을 보내기 위해 이 기기의 푸시 토큰을 저장합니다. 알림은 설정에서 언제든 끌 수 있습니다.',
    ],
  },
  {
    title: '제6조 (회원 탈퇴)',
    items: [
      '회원은 설정 화면에서 언제든 탈퇴할 수 있습니다.',
      '탈퇴하면 30일 동안 유예 기간을 두며, 이 기간 안에 같은 계정으로 로그인하면 계정을 되살릴 수 있습니다.',
      '유예 기간이 지나면 계정과 학습 기록이 모두 삭제되며 되돌릴 수 없습니다.',
    ],
  },
  {
    title: '제7조 (책임의 제한)',
    items: [
      '서비스는 AI가 만든 내용의 정확성을 보장하지 않으며, 그 내용을 이용해 생긴 결과에 대해 책임지지 않습니다.',
      '천재지변, 외부 서비스(AI 모델, 알림, 저장소 등)의 장애처럼 서비스가 통제할 수 없는 이유로 생긴 문제에 대해서는 책임이 제한됩니다.',
    ],
  },
  {
    title: '제8조 (약관의 변경)',
    items: ['약관을 바꾸면 시행일과 바뀐 내용을 서비스 안에서 미리 알립니다.'],
  },
]

// 이용약관 (/terms). 로그인하지 않아도 볼 수 있음
const TermsPage = () => {
  const navigate = useNavigate()
  // key가 'default'면 이 앱 안에서 이동해 온 게 아니라 주소로 바로 연 화면
  const location = useLocation()

  return (
    <main className="grid gap-6 px-6 py-8">
      <header className="grid gap-3">
        {/* 여러 곳에서 들어오므로 온 곳으로 돌아감 (주소를 직접 열어 이전 화면이 없으면 홈으로) */}
        <button
          type="button"
          className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground"
          onClick={() => (location.key === 'default' ? navigate('/home') : navigate(-1))}
        >
          ← 뒤로
        </button>
        <h1 className="text-2xl font-semibold">이용약관</h1>
        <p className="text-sm text-muted-foreground">시행일: {EFFECTIVE_DATE}</p>
      </header>

      {SECTIONS.map((section) => (
        <section key={section.title} className="grid gap-2">
          <h2 className="font-semibold">{section.title}</h2>
          <ol className="grid list-decimal gap-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  )
}

export default TermsPage
