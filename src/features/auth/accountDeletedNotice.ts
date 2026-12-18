// 탈퇴 직후 로그인 화면에 안내를 한 번 보여 주기 위한 표시
// 주소(?deleted=1)로 넘기지 않는 이유: 로그인 상태를 비우는 순간 보호 라우트가 먼저 /login으로 보내서,
// 뒤이어 부른 이동이 덮어써지거나 그 반대가 되는 등 순서를 장담할 수 없음
const KEY = 'accountDeletedNotice'

export const markAccountDeleted = (): void => {
  try {
    sessionStorage.setItem(KEY, '1')
  } catch {
    // 저장 공간을 못 쓰면 안내만 빠짐
  }
}

// 표시가 있는지 읽기만 함 (지우기는 clearAccountDeletedNotice로. 개발 모드에서 초기값 함수가 두 번 불려도 같은 값을 받도록)
export const hasAccountDeletedNotice = (): boolean => {
  try {
    return sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export const clearAccountDeletedNotice = (): void => {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // 위와 같음
  }
}
