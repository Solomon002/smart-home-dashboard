import { useState, type FormEvent } from 'react'
import { useSchedules } from '../../stores/schedules'
import type { Device, DevicePatch } from '../../types/device'
import { clampTemp, MAX_TEMP, MIN_TEMP, STEP } from '../controls/dial'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

interface Action {
  label: string
  patch: DevicePatch
}

const actions: Record<Exclude<Device['type'], 'thermostat'>, Action[]> = {
  light: [
    { label: 'Turn on', patch: { on: true } },
    { label: 'Turn off', patch: { on: false } },
  ],
  lock: [
    { label: 'Lock', patch: { locked: true } },
    { label: 'Unlock', patch: { locked: false } },
  ],
  camera: [
    { label: 'Start recording', patch: { recording: true } },
    { label: 'Stop recording', patch: { recording: false } },
  ],
}

export function ScheduleEditor({ device }: { device: Device }) {
  const all = useSchedules((s) => s.schedules)
  const add = useSchedules((s) => s.add)
  const remove = useSchedules((s) => s.remove)
  const schedules = all.filter((s) => s.deviceId === device.id).sort((a, b) => a.time.localeCompare(b.time))

  const [time, setTime] = useState('07:00')
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4])
  const [actionIndex, setActionIndex] = useState(0)
  const [temp, setTemp] = useState(21)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const action =
      device.type === 'thermostat'
        ? { label: `Set to ${clampTemp(temp)}°C`, patch: { targetTemp: clampTemp(temp) } }
        : actions[device.type][actionIndex]
    add({ deviceId: device.id, time, days: [...days].sort(), ...action })
  }

  const field = 'rounded-md border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-700'

  return (
    <div className="text-sm">
      <h4 className="font-medium">Schedule</h4>
      {schedules.length === 0 && <p className="mt-1 text-slate-500">No schedules yet.</p>}
      <ul>
        {schedules.map((s) => (
          <li key={s.id} className="mt-1 flex justify-between gap-2">
            <span>
              {s.time} {s.label} ({s.days.map((d) => DAYS[d]).join(', ')})
            </span>
            <button type="button" onClick={() => remove(s.id)} className="underline" aria-label={`Remove ${s.time} ${s.label}`}>
              Remove
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="mt-3 space-y-2">
        <div className="flex flex-wrap gap-2">
          <input type="time" required aria-label="Time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
          {device.type === 'thermostat' ? (
            <input
              type="number"
              required
              aria-label="Target temperature"
              min={MIN_TEMP}
              max={MAX_TEMP}
              step={STEP}
              value={temp}
              onChange={(e) => setTemp(Number(e.target.value))}
              className={`w-20 ${field}`}
            />
          ) : (
            <select aria-label="Action" value={actionIndex} onChange={(e) => setActionIndex(Number(e.target.value))} className={`${field} dark:bg-slate-900`}>
              {actions[device.type].map((a, i) => (
                <option key={a.label} value={i}>
                  {a.label}
                </option>
              ))}
            </select>
          )}
        </div>
        <fieldset className="flex flex-wrap gap-x-3 gap-y-1">
          <legend className="sr-only">Days</legend>
          {DAYS.map((day, i) => (
            <label key={day} className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={days.includes(i)}
                onChange={() => setDays((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))}
              />
              {day}
            </label>
          ))}
        </fieldset>
        <button type="submit" disabled={days.length === 0} className={`${field} disabled:opacity-40`}>
          Add schedule
        </button>
      </form>
    </div>
  )
}
