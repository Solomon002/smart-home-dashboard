import { useEffect } from 'react'
import { useNotifications, type Notification } from '../../stores/notifications'

function Toast({ notification }: { notification: Notification }) {
  const dismiss = useNotifications((s) => s.dismissToast)
  const { id, level, message } = notification

  useEffect(() => {
    const timer = setTimeout(() => dismiss(id), 5000)
    return () => clearTimeout(timer)
  }, [id, dismiss])

  return (
    <div
      role={level === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-lg border bg-white p-3 text-sm shadow-lg dark:bg-slate-900 ${
        level === 'error' ? 'border-red-500' : 'border-slate-300 dark:border-slate-700'
      }`}
    >
      <p className="flex-1">{message}</p>
      <button type="button" onClick={() => dismiss(id)} aria-label="Dismiss notification">
        ×
      </button>
    </div>
  )
}

export function Toasts() {
  const items = useNotifications((s) => s.items)

  return (
    <div className="fixed right-4 bottom-4 z-10 flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {items
        .filter((n) => n.toast)
        .slice(0, 3)
        .map((n) => (
          <Toast key={n.id} notification={n} />
        ))}
    </div>
  )
}
