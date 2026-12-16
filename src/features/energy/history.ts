import type { Device } from '../../types/device'

export const HOUR = 3_600_000
export const DAY = 24 * HOUR

export interface HourlyPoint {
  t: number // start of the hour, ms
  kwh: Record<string, number> // energy used by each device in that hour
}

export interface History {
  points: HourlyPoint[]
  surgeTimes: number[] // hours where a fault was injected, for tests
}

const SURGE_KWH = 2.5

/** Small seeded random generator, so the same seed always gives the same history. */
export function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const BASE_WATTS = { light: 9, thermostat: 110, lock: 1, camera: 4 } as const

/** How busy a device is at a given hour of the day (0-1). */
function usageFactor(type: Device['type'], hour: number): number {
  const morning = hour >= 5 && hour < 9
  const evening = hour >= 17 && hour < 23
  if (type === 'thermostat') return morning || evening ? 1 : 0.3
  if (type === 'light') return morning || evening ? 1 : 0.05
  return 1
}

/**
 * Makes `days` of believable hourly usage ending at the last full hour before `endMs`.
 * A few thermostat power surges are added so there is something to detect.
 */
export function generateHistory(devices: Device[], endMs: number, days = 30, seed = 42): History {
  const random = mulberry32(seed)
  const count = days * 24
  const last = Math.floor(endMs / HOUR) * HOUR - HOUR

  const points: HourlyPoint[] = Array.from({ length: count }, (_, i) => {
    const t = last - (count - 1 - i) * HOUR
    const hour = new Date(t).getHours()
    const kwh: Record<string, number> = {}
    for (const device of devices) {
      const watts = BASE_WATTS[device.type] * usageFactor(device.type, hour)
      kwh[device.id] = (watts * (0.85 + 0.3 * random())) / 1000
    }
    return { t, kwh }
  })

  const thermostats = devices.filter((d) => d.type === 'thermostat')
  const surgeTimes: number[] = []
  if (thermostats.length > 0) {
    // Four surges, each in its own part of the period.
    for (let k = 0; k < 4; k++) {
      const index = Math.floor(count * (0.15 + 0.2 * k) + random() * count * 0.1)
      points[index].kwh[thermostats[k % thermostats.length].id] += SURGE_KWH
      surgeTimes.push(points[index].t)
    }
  }

  return { points, surgeTimes }
}
