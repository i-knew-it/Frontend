// 푸시 알림 서비스 워커
// 서버(FCM)가 보낸 알림을 띄우고, 누르면 오늘의 질문 화면을 엶
// Firebase SDK 없이 푸시 이벤트를 직접 처리하므로 설정값이 필요 없음

const QUESTION_PATH = '/question'

// 새 버전이 설치되면 열린 탭이 모두 닫힐 때까지 기다리지 않고 바로 교체함
// (캐시를 쓰지 않아서 옛 버전과 섞여도 문제가 없고, 안 하면 수정한 알림 동작이 탭을 다 닫기 전까지 반영되지 않음)
self.addEventListener('install', () => {
  self.skipWaiting()
})

// 새로 등록되면 이미 열려 있는 탭도 바로 이 서비스 워커가 맡게 함
// (안 하면 등록 전에 연 탭은 다음에 새로 열 때까지 맡지 않아서, 알림을 눌러도 그 탭을 이동시킬 수 없음)
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    // 형식이 다르면 기본 문구로 띄움
  }
  const notification = payload.notification || {}

  event.waitUntil(
    self.registration.showNotification(notification.title || '아는 줄 알았어', {
      body: notification.body || '',
      icon: '/favicon.svg',
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  event.waitUntil(
    (async () => {
      // 이미 열려 있는 탭이 있으면 그 탭을 이동시킨 뒤 앞으로 가져오고, 없으면 새 탭을 엶
      // 이동(navigate)을 먼저 함: focus를 먼저 하면 알림 클릭으로 받은 창 열기 권한을 써 버려서,
      // 이동에 실패했을 때 openWindow까지 막힘
      // navigate는 이 서비스 워커가 맡은 탭만 가능하므로 맡지 않은 탭(includeUncontrolled 없이)은 처음부터 제외
      const windows = await self.clients.matchAll({ type: 'window' })
      for (const client of windows) {
        try {
          const navigated = await client.navigate(QUESTION_PATH)
          if (navigated) {
            await navigated.focus()
            return
          }
        } catch {
          // 이 탭은 이동할 수 없으니 다음 탭을 시도
        }
      }
      await self.clients.openWindow(QUESTION_PATH)
    })(),
  )
})
