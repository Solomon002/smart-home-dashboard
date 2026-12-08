import { useEffect } from 'react'
import { useNotifications } from '../../stores/notifications'

export function NotificationsPage() {
  const { items, markAllRead, clear } = useNotifications()
  const unread = items.some((n) => !n.read)

  // Opening the page counts as reading what is on it.
  useEffect(() => {
    if (unread) markAllRead()
  }, [unread, markAllRead])

  return (
    <>
      <h1 className="text-2xl font-semibold">Notifications</h1>
      {items.length === 0 ? (
        <p className="mt-2 text-slate-500 dark:text-slate-400">Nothing yet.</p>
      ) : (
        <>
          <button type="button" onClick={clear} className="mt-2 text-sm underline">
            Clear all
          </button>
          <ul className="mt-4 max-w-2xl divide-y divide-slate-200 dark:divide-slate-800">
            {items.map((n) => (
              <li key={n.id} className="flex justify-between gap-4 py-2 text-sm">
                <span className={n.level === 'error' ? 'text-red-600 dark:text-red-400' : ''}>{n.message}</span>
                <time className="shrink-0 text-slate-500" dateTime={new Date(n.timestamp).toISOString()}>
                  {new Date(n.timestamp).toLocaleTimeString()}
                </time>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
