// 푸시 알림 서비스 워커
// 서버(FCM)가 보낸 알림을 띄우고, 누르면 오늘의 질문 화면을 엶
// Firebase SDK 없이 푸시 이벤트를 직접 처리하므로 설정값이 필요 없음

const QUESTION_PATH = '/question'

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
      // 이미 열려 있는 탭이 있으면 그 탭을 앞으로 가져와 이동시키고, 없으면 새 탭을 엶
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of windows) {
        try {
          await client.focus()
          await client.navigate(QUESTION_PATH)
          return
        } catch {
          // 이 탭은 이동할 수 없으니 다음 탭을 시도
        }
      }
      await self.clients.openWindow(QUESTION_PATH)
    })(),
  )
})
