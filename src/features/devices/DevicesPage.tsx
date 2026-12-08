import { rooms } from '../../data/devices'
import { useDeviceViews } from '../../stores/devices'
import { DeviceCard } from './DeviceCard'

export function DevicesPage() {
  const devices = useDeviceViews()
  const onlineCount = devices.filter((d) => d.online).length

  return (
    <>
      <h1 className="text-2xl font-semibold">Devices</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {onlineCount} of {devices.length} online
      </p>
      {rooms.map((room) => (
        <section key={room.id} aria-labelledby={`room-${room.id}`} className="mt-8">
          <h2 id={`room-${room.id}`} className="mb-3 text-lg font-medium">
            {room.label}
          </h2>
          <ul className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {devices
              .filter((d) => d.room === room.id)
              .map((d) => (
                <DeviceCard key={d.id} device={d} />
              ))}
          </ul>
        </section>
      ))}
    </>
  )
}
