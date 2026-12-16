import { NavLink, Outlet } from 'react-router'
import { NORMAL_FAILURE_RATE, useSimulation } from '../api/mockApi'
import { useAutomationRunner } from '../features/automations/useAutomationRunner'
import { Toasts } from '../features/notifications/Toasts'
import { useNotifications } from '../stores/notifications'
import { useTheme } from '../stores/theme'
import { useDeviceStream } from '../stream/useDeviceStream'

const links = [
  { to: '/', label: 'Devices' },
  { to: '/energy', label: 'Energy' },
  { to: '/automations', label: 'Automations' },
  { to: '/events', label: 'Event log' },
  { to: '/notifications', label: 'Notifications' },
]

export function AppLayout() {
  const { theme, toggle } = useTheme()
  useDeviceStream()
  useAutomationRunner()
  const unread = useNotifications((s) => s.items.filter((n) => !n.read).length)
  const forceFail = useSimulation((s) => s.failureRate === 1)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex dark:bg-slate-950 dark:text-slate-100">
      <aside className="border-b border-slate-200 p-4 md:w-56 md:border-r md:border-b-0 dark:border-slate-800">
        <p className="mb-4 text-lg font-semibold">Smart Home</p>
        <nav aria-label="Main" className="flex flex-wrap gap-1 md:flex-col">
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                }`
              }
            >
              {label}
              {to === '/notifications' && unread > 0 && ` (${unread})`}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={toggle}
          className="mt-4 rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700"
        >
          Switch to {theme === 'dark' ? 'light' : 'dark'} mode
        </button>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={forceFail}
            onChange={(e) => useSimulation.setState({ failureRate: e.target.checked ? 1 : NORMAL_FAILURE_RATE })}
          />
          Force command failures
        </label>
      </aside>
      <Toasts />
      <main className="flex-1 p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  )
}
