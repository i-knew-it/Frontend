import type { ConceptTag, LevelType } from '@/features/study/types'

// 분야 하나와 그 분야의 수준 (백엔드 FieldLevelResponse / FieldLevelRequest)
export interface FieldLevel {
  conceptTag: ConceptTag
  level: LevelType
}

// GET·PATCH /users/me/settings 응답: 고른 순서대로 (처음 고른 분야가 앞, 새로 추가한 분야는 뒤)
export interface UserSettings {
  fields: FieldLevel[]
}

// PATCH /users/me/settings 요청: fields를 보내면 분야 목록 전체를 이 목록으로 바꿈 (추가·제거·수준 변경)
export interface UserSettingsUpdate {
  fields: FieldLevel[]
}

// DELETE /users/me 요청: 비밀번호로 가입한 계정은 password, 구글처럼 비밀번호가 없는 계정은 메일로 받은 code
export type DeleteAccountRequest = { password: string } | { code: string }
