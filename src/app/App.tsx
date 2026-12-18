import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { AutomationsPage } from '../features/automations/AutomationsPage'
import { DevicesPage } from '../features/devices/DevicesPage'
import { EventLogPage } from '../features/events/EventLogPage'
import { NotificationsPage } from '../features/notifications/NotificationsPage'
import { Placeholder } from '../pages/Placeholder'
import { Spinner } from './Spinner'
import { AppLayout } from './AppLayout'

// The chart library is large, so only load it when the Energy page is opened.
const EnergyPage = lazy(() => import('../features/energy/EnergyPage').then((m) => ({ default: m.EnergyPage })))

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DevicesPage />} />
        <Route
          path="energy"
          element={
            <Suspense fallback={<Spinner />}>
              <EnergyPage />
            </Suspense>
          }
        />
        <Route path="automations" element={<AutomationsPage />} />
        <Route path="events" element={<EventLogPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Route>
    </Routes>
  )
}
