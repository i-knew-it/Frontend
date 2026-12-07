import type { ConceptTag, LevelType } from '@/features/study/types'

// 화면에 보여줄 분야 이름
export const CONCEPT_TAG_LABELS: Record<ConceptTag, string> = {
  OS: '운영체제',
  Network: '네트워크',
  DB: '데이터베이스',
  DataStructure: '자료구조',
  Algorithm: '알고리즘',
  Java: 'Java',
  Python: 'Python',
  JavaScript: 'JavaScript',
  TypeScript: 'TypeScript',
  CppLang: 'C++',
  Spring: 'Spring',
  React: 'React',
  NodeJS: 'Node.js',
}

// 온보딩에서 묶어서 보여줄 분야 (백엔드 ConceptTags의 순서와 같음)
export const CONCEPT_TAG_GROUPS: { title: string; tags: ConceptTag[] }[] = [
  { title: 'CS 기초', tags: ['OS', 'Network', 'DB', 'DataStructure', 'Algorithm'] },
  { title: '언어', tags: ['Java', 'Python', 'JavaScript', 'TypeScript', 'CppLang'] },
  { title: '프레임워크', tags: ['Spring', 'React', 'NodeJS'] },
]

export const LEVEL_LABELS: Record<LevelType, string> = {
  BEGINNER: '입문',
  ELEMENTARY: '초급',
  INTERMEDIATE: '중급',
}

export const LEVELS: LevelType[] = ['BEGINNER', 'ELEMENTARY', 'INTERMEDIATE']
