import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { NORMAL_FAILURE_RATE, useSimulation } from '../api/mockApi'
import { useAutomationRunner } from '../features/automations/useAutomationRunner'
import { Toasts } from '../features/notifications/Toasts'
import { useNotifications } from '../stores/notifications'
import { useTheme } from '../stores/theme'
import { useDeviceStream } from '../stream/useDeviceStream'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="nav-icon">
      {children}
    </svg>
  )
}

const links = [
  {
    to: '/',
    label: 'Devices',
    icon: (
      <Icon>
        <path d="M4 11 12 4l8 7v8.5a.5.5 0 0 1-.5.5H15v-5.5H9V20H4.5a.5.5 0 0 1-.5-.5Z" />
      </Icon>
    ),
  },
  {
    to: '/energy',
    label: 'Energy',
    icon: (
      <Icon>
        <path d="M13 2.5 5 13.5h6l-1 8 8-11h-6Z" />
      </Icon>
    ),
  },
  {
    to: '/automations',
    label: 'Automations',
    icon: (
      <Icon>
        <path d="M5 7h9M18 7h1M5 17h1M10 17h9" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="8" cy="17" r="2" />
      </Icon>
    ),
  },
  {
    to: '/events',
    label: 'Event log',
    icon: (
      <Icon>
        <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
      </Icon>
    ),
  },
  {
    to: '/notifications',
    label: 'Notifications',
    icon: (
      <Icon>
        <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15ZM10 21h4" />
      </Icon>
    ),
  },
]

export function AppLayout() {
  const { theme, toggle } = useTheme()
  useDeviceStream()
  useAutomationRunner()
  const unread = useNotifications((s) => s.items.filter((n) => !n.read).length)
  const forceFail = useSimulation((s) => s.failureRate === 1)
  const [menuOpen, setMenuOpen] = useState(false)

  // A phone's menu closes when you pick a page, or press Escape.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <div className="min-h-screen">
      <header className="bar">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            className="icon-btn sm:hidden"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="main-menu"
            onClick={() => setMenuOpen(true)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <p className="mr-auto text-xl font-semibold tracking-tight whitespace-nowrap sm:mr-2">Smart Home</p>

          {menuOpen && (
            <button
              type="button"
              aria-label="Close menu"
              className="fixed inset-0 z-40 bg-ink/50 sm:hidden"
              onClick={() => setMenuOpen(false)}
            />
          )}

          {/* On phones this is a drawer from the left; from sm up it is the top bar. */}
          <div id="main-menu" className={`menu ${menuOpen ? 'is-open' : ''}`}>
            <p className="menu-title sm:hidden">Smart Home</p>
            <nav aria-label="Main" className="flex flex-col gap-1 sm:flex-row sm:flex-wrap">
              {links.map(({ to, label, icon }) => (
                <NavLink key={to} to={to} end={to === '/'} className="nav-link" onClick={() => setMenuOpen(false)}>
                  {icon}
                  {label}
                  {to === '/notifications' && unread > 0 && ` (${unread})`}
                </NavLink>
              ))}
            </nav>
            <label className="menu-option flex min-h-10 items-center gap-2 text-sm sm:ml-auto">
              <input
                type="checkbox"
                checked={forceFail}
                onChange={(e) => useSimulation.setState({ failureRate: e.target.checked ? 1 : NORMAL_FAILURE_RATE })}
              />
              Force command failures
            </label>
          </div>

          <button
            type="button"
            onClick={toggle}
            className="icon-btn"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <circle cx="12" cy="12" r="4.2" />
                <path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
              </svg>
            )}
          </button>
        </div>
      </header>
      <Toasts />
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
