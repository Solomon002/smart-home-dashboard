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
      <h1>Notifications</h1>
      {items.length === 0 ? (
        <p className="muted mt-2">Nothing yet.</p>
      ) : (
        <>
          <button type="button" onClick={clear} className="btn mt-4">
            Clear all
          </button>
          <ul className="panel mt-6 max-w-2xl divide-y divide-rule py-2">
            {items.map((n) => (
              <li key={n.id} className="flex justify-between gap-4 py-3 text-sm">
                <span className={n.level === 'error' ? 'font-semibold' : ''}>
                  {n.level === 'error' && <span className="chip chip-loud mr-2">Error</span>}
                  {n.message}
                </span>
                <time className="muted fine shrink-0" dateTime={new Date(n.timestamp).toISOString()}>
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
