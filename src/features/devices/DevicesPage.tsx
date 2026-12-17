import { rooms } from '../../data/devices'
import { useDeviceViews } from '../../stores/devices'
import { DeviceCard } from './DeviceCard'

export function DevicesPage() {
  const devices = useDeviceViews()
  const onlineCount = devices.filter((d) => d.online).length

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1>Devices</h1>
        <p className="muted">
          {onlineCount} of {devices.length} online
        </p>
      </div>
      {rooms.map((room) => (
        <section key={room.id} aria-labelledby={`room-${room.id}`} className="mt-10">
          <h2 id={`room-${room.id}`} className="mb-4">
            {room.label}
          </h2>
          <ul className="grid items-start gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr))]">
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
