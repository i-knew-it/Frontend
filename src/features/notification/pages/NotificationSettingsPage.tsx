import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import ErrorRetry from '@/components/common/ErrorRetry'
import FormError from '@/components/common/FormError'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useNotificationSettings, useUpdateNotificationSettings } from '@/features/notification/hooks/useNotificationSettings'
import { isPushAvailable, registerPushToken } from '@/features/notification/pushToken'
import { getApiErrorMessage } from '@/utils/apiError'
import { cn } from 'cn'

const TOKEN_ERROR_MESSAGE = '이 기기에서 알림을 받을 준비를 하지 못했어요. 잠시 후 다시 시도해 주세요.'
const BLOCKED_MESSAGE = '브라우저에서 알림이 차단되어 있어요. 주소창의 사이트 설정에서 알림을 허용한 뒤 다시 켜 주세요.'

// 알림 설정 (/settings/notifications): 알림 켜기·끄기와 받을 시각
const NotificationSettingsPage = () => {
  const { data: settings, isPending, isError, error, refetch } = useNotificationSettings()
  const { mutateAsync: update, isPending: isSaving } = useUpdateNotificationSettings()

  // null이면 아직 확인 중. 이 브라우저에서 푸시를 쓸 수 있는지
  const [available, setAvailable] = useState<boolean | null>(null)
  const [permission, setPermission] = useState<NotificationPermission | null>(
    typeof Notification === 'undefined' ? null : Notification.permission,
  )
  // 사용자가 고르고 있는 시각 (null이면 서버에 저장된 값 그대로)
  const [draftTime, setDraftTime] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    void isPushAvailable()
      .then(setAvailable)
      .catch(() => setAvailable(false))
  }, [])

  const time = draftTime ?? settings?.notifyAt ?? ''
  const timeChanged = !!settings && time !== '' && time !== settings.notifyAt

  const handleToggle = async () => {
    if (!settings || isSaving) return
    setMessage(null)
    try {
      if (settings.enabled) {
        await update({ enabled: false })
        return
      }

      // 켤 때만 브라우저에 알림 권한을 물어봄
      const result = await Notification.requestPermission()
      setPermission(result)
      if (result !== 'granted') {
        setMessage(BLOCKED_MESSAGE)
        return
      }
      try {
        await registerPushToken()
      } catch (e) {
        // 서버 응답이 있으면 그 문구를, 브라우저·Firebase 쪽 실패면 안내 문구를 보여 줌
        setMessage(axios.isAxiosError(e) && e.response ? getApiErrorMessage(e) : TOKEN_ERROR_MESSAGE)
        return
      }
      await update({ enabled: true })
    } catch (e) {
      setMessage(getApiErrorMessage(e))
    }
  }

  const handleSaveTime = async () => {
    if (!timeChanged || isSaving) return
    setMessage(null)
    try {
      await update({ notifyAt: time })
      setDraftTime(null)
    } catch (e) {
      setMessage(getApiErrorMessage(e))
    }
  }

  return (
    <main className="grid gap-6 px-6 py-8">
      <header>
        <Link to="/settings" className="-m-3 inline-block w-fit p-3 text-sm text-muted-foreground">
          ← 설정
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">알림 설정</h1>
      </header>

      {isPending && (
        <div className="grid gap-3" aria-label="불러오는 중">
          <div className="h-14 w-full animate-pulse rounded-2xl bg-muted" />
          <div className="h-14 w-full animate-pulse rounded-2xl bg-muted" />
        </div>
      )}

      {isError && <ErrorRetry error={error} onRetry={() => void refetch()} />}

      {settings && (
        <div className="grid gap-5">
          <FormError message={message} />

          {available === false && (
            <p role="status" className="rounded-2xl bg-muted px-4 py-3 text-sm">
              이 브라우저에서는 알림을 받을 수 없어요. 다른 브라우저로 접속해 주세요.
            </p>
          )}

          {available && settings.enabled && permission !== 'granted' && (
            <p role="status" className="rounded-2xl bg-muted px-4 py-3 text-sm">
              브라우저 알림이 꺼져 있어서 이 기기로는 알림이 오지 않아요. 알림을 껐다가 다시 켜 주세요.
            </p>
          )}

          <section className="flex items-center justify-between gap-4 rounded-3xl border border-border p-5">
            <div className="grid gap-1">
              <h2 id="notify-toggle-label" className="font-medium">
                오늘의 질문 알림
              </h2>
              <p className="text-sm text-muted-foreground">매일 정해진 시각에 오늘의 질문을 알려 드려요.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.enabled}
              aria-labelledby="notify-toggle-label"
              // 푸시 지원 여부는 켤 때만 필요함. 끄기는 서버 설정만 바꾸므로, 지원하지 않는 브라우저에서도 끌 수 있게 함
              disabled={isSaving || (!settings.enabled && available !== true)}
              onClick={() => void handleToggle()}
              className={cn(
                'relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50',
                settings.enabled ? 'bg-primary' : 'bg-input',
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 left-0.5 size-6 rounded-full bg-background shadow transition-transform',
                  settings.enabled && 'translate-x-5',
                )}
              />
            </button>
          </section>

          <section className="grid gap-3 rounded-3xl border border-border p-5">
            <label htmlFor="notify-time" className="font-medium">
              알림 시각
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="notify-time"
                type="time"
                value={time}
                disabled={isSaving}
                onChange={(e) => setDraftTime(e.target.value)}
                className="w-fit"
              />
              <Button type="button" disabled={!timeChanged || isSaving} onClick={() => void handleSaveTime()}>
                {isSaving ? '저장 중…' : '저장'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              설정한 시각부터 30분 안에 하루 한 번 보내요. 실제로 도착하는 시각은 조금 늦어질 수 있어요. 오늘 이미 알림을 받았다면
              바꾼 시각은 내일부터 적용돼요.
            </p>
          </section>
        </div>
      )}
    </main>
  )
}

export default NotificationSettingsPage
