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
  const button = 'rounded-md border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40 dark:border-slate-700'

  return (
    <li
      aria-label={name}
      className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-medium">{name}</h3>
        <span
          className={`flex shrink-0 items-center gap-1.5 text-xs ${
            online ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <span aria-hidden className={`size-2 rounded-full ${online ? 'bg-emerald-500' : 'bg-slate-400'}`} />
          {online ? 'Online' : 'Offline'}
        </span>
      </div>
      {/* An offline device's last values may be stale, so don't show them as current. */}
      <p className="mt-3 text-sm">{online ? summary(device) : 'No data'}</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {online ? `${powerW} W` : '— W'}
        {saving && ' · Saving…'}
      </p>

      <div className="mt-3 flex gap-2">
        {action && (
          <button type="button" disabled={!online} onClick={() => send(action.patch)} className={button}>
            {action.label}
          </button>
        )}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={button}>
          {open ? 'Close' : 'More'}
        </button>
      </div>

      {open && (
        <div className="mt-4 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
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
