import { useState } from 'react'
import { useDevices } from '../../stores/devices'
import type { Device, DevicePatch } from '../../types/device'
import { LightControls } from '../controls/LightControls'
import { ThermostatDial } from '../controls/ThermostatDial'
import { ScheduleEditor } from '../schedules/ScheduleEditor'

function summary(device: Device): string {
  switch (device.type) {
    case 'light':
      return device.on ? `On, ${device.brightness}% brightness` : 'Off'
    case 'thermostat':
      return `${device.currentTemp.toFixed(1)}°C now, set to ${device.targetTemp}°C`
    case 'lock':
      return device.locked ? 'Locked' : 'Unlocked'
    case 'camera':
      return device.recording ? 'Recording' : 'Idle'
  }
}

/** The one-click action shown on the card itself. Thermostats use the dial instead. */
function quickAction(device: Device): { label: string; patch: DevicePatch } | null {
  switch (device.type) {
    case 'light':
      return { label: device.on ? 'Turn off' : 'Turn on', patch: { on: !device.on } }
    case 'lock':
      return { label: device.locked ? 'Unlock' : 'Lock', patch: { locked: !device.locked } }
    case 'camera':
      return { label: device.recording ? 'Stop recording' : 'Start recording', patch: { recording: !device.recording } }
    case 'thermostat':
      return null
  }
}

export function DeviceCard({ device }: { device: Device }) {
  const { id, name, online, powerW } = device
  const sendCommand = useDevices((s) => s.sendCommand)
  const saving = useDevices((s) => s.pending.some((c) => c.deviceId === id))
  const [open, setOpen] = useState(false)
  const send = (patch: DevicePatch) => void sendCommand(id, patch)
  const action = quickAction(device)
  const lit = online && ((device.type === 'light' && device.on) || (device.type === 'camera' && device.recording))

  return (
    <li aria-label={name} className={`tile ${lit ? 'is-lit' : ''} ${online ? '' : 'is-offline'}`}>
      <div className="flex items-start justify-between gap-3">
        <h3>{name}</h3>
        <span className={`chip ${online ? 'chip-met' : 'chip-off'}`}>{online ? 'Online' : 'Offline'}</span>
      </div>
      {/* An offline device's last values may be stale, so don't show them as current. */}
      <p className="text-lg font-semibold tracking-tight">{online ? summary(device) : 'No data'}</p>
      <p className="muted fine">
        {online ? `${powerW} W` : '— W'}
        {saving && <span className="ml-2 font-semibold text-ink">Saving…</span>}
      </p>

      <div className="mt-auto flex flex-wrap gap-2 pt-2">
        {action && (
          <button
            type="button"
            disabled={!online}
            onClick={() => send(action.patch)}
            className={`btn ${device.type === 'light' ? 'btn-primary' : ''}`}
          >
            {action.label}
          </button>
        )}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn">
          {open ? 'Close' : 'More'}
        </button>
      </div>

      {open && (
        <div className="mt-2 space-y-5 border-t border-rule pt-5">
          {device.type === 'light' && <LightControls light={device} disabled={!online} onChange={send} />}
          {device.type === 'thermostat' && (
            <ThermostatDial
              label={`${name} target temperature`}
              value={device.targetTemp}
              disabled={!online}
              onCommit={(targetTemp) => send({ targetTemp })}
            />
          )}
          <ScheduleEditor device={device} />
        </div>
      )}
    </li>
  )
}
