import type { LogEntry } from '../../stores/eventLog'
import type { Device } from '../../types/device'
import { mulberry32 } from '../energy/history'

/**
 * Makes `count` believable past log entries, oldest first, ending just before `endMs`.
 * The same seed always gives the same log, so tests and demos are repeatable.
 */
export function generateLog(devices: Device[], endMs: number, count: number, seed = 7): LogEntry[] {
  if (devices.length === 0 || count <= 0) return []
  const random = mulberry32(seed)
  const span = count * 20_000 // about one entry every 20 seconds
  const entries: LogEntry[] = []
  let t = endMs - span

  for (let i = 0; i < count; i++) {
    t += 5_000 + random() * 30_000
    const device = devices[Math.floor(random() * devices.length)]
    const base = { id: i + 1, t, deviceId: device.id, deviceName: device.name, room: device.room }
    const roll = random()

    if (roll < 0.06) {
      const online = random() < 0.5
      entries.push({
        ...base,
        kind: 'connectivity',
        level: online ? 'info' : 'warn',
        message: online ? 'Back online' : 'Went offline',
      })
    } else if (roll < 0.14) {
      const failed = random() < 0.3
      entries.push({
        ...base,
        kind: 'command',
        level: failed ? 'error' : 'info',
        message: failed ? 'Command failed and was undone' : 'Command applied',
      })
    } else if (roll < 0.55 && device.type === 'thermostat') {
      entries.push({
        ...base,
        kind: 'telemetry',
        level: 'info',
        message: `Temperature ${(18 + random() * 6).toFixed(1)} °C`,
      })
    } else {
      entries.push({
        ...base,
        kind: 'telemetry',
        level: 'info',
        message: `Power draw ${(random() * 120).toFixed(1)} W`,
      })
    }
  }
  // Random gaps drift, so slide everything to end just before `endMs` with no gap to live events.
  const shift = endMs - 1_000 - entries[entries.length - 1].t
  return entries.map((e) => ({ ...e, t: e.t + shift }))
}
