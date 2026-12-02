// 백엔드 ConceptTags, LevelType과 같은 값
// (분야는 질문·온보딩·학습 기록에서 같이 쓰므로 한곳에 둠)

export type ConceptTag =
  | 'OS'
  | 'Network'
  | 'DB'
  | 'DataStructure'
  | 'Algorithm'
  | 'Java'
  | 'Python'
  | 'JavaScript'
  | 'TypeScript'
  | 'CppLang'
  | 'Spring'
  | 'React'
  | 'NodeJS'

export type LevelType = 'BEGINNER' | 'ELEMENTARY' | 'INTERMEDIATE'
