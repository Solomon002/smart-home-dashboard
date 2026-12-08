import { Route, Routes } from 'react-router'
import { DevicesPage } from '../features/devices/DevicesPage'
import { NotificationsPage } from '../features/notifications/NotificationsPage'
import { Placeholder } from '../pages/Placeholder'
import { AppLayout } from './AppLayout'

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DevicesPage />} />
        <Route path="energy" element={<Placeholder title="Energy" />} />
        <Route path="automations" element={<Placeholder title="Automations" />} />
        <Route path="events" element={<Placeholder title="Event log" />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Route>
    </Routes>
  )
}
