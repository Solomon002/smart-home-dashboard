import { findSurges, median } from './anomalies'
import { HOUR, type HourlyPoint } from './history'

export interface Bucket {
  t: number
  kwh: number
  anomaly: boolean
}

export interface Aggregated {
  unit: 'hour' | 'day'
  buckets: Bucket[]
  byDevice: Record<string, number> // total kWh per device across the range
}

const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0)
const total = (point: HourlyPoint) => Object.values(point.kwh).reduce((a, b) => a + b, 0)

/**
 * Evening is busier than night, so a plain check would flag every evening.
 * Instead compare each hour with the usual level for that hour of the day.
 */
export function hourlySurgeTimes(points: HourlyPoint[]): Set<number> {
  const usual = Array.from({ length: 24 }, (_, hour) =>
    median(points.filter((p) => new Date(p.t).getHours() === hour).map(total)),
  )
  // A ratio, not a difference: busy hours naturally vary by more kWh than quiet ones.
  const ratios = points.map((p) => total(p) / (usual[new Date(p.t).getHours()] || 1))
  return new Set(findSurges(ratios).map((i) => points[i].t))
}

/** Totals the usage in a range, by hour for short ranges and by day for longer ones. */
export function aggregate(points: HourlyPoint[], fromMs: number, toMs: number): Aggregated {
  const unit = toMs - fromMs <= 48 * HOUR ? 'hour' : 'day'
  const byDevice: Record<string, number> = {}
  const totals = new Map<number, number>()

  for (const point of points) {
    if (point.t < fromMs || point.t > toMs) continue
    const key = unit === 'hour' ? point.t : startOfDay(point.t)
    let sum = 0
    for (const [id, kwh] of Object.entries(point.kwh)) {
      byDevice[id] = (byDevice[id] ?? 0) + kwh
      sum += kwh
    }
    totals.set(key, (totals.get(key) ?? 0) + sum)
  }

  const entries = [...totals]
  const flagged =
    unit === 'hour'
      ? hourlySurgeTimes(points)
      : new Set(findSurges(entries.map(([, kwh]) => kwh)).map((i) => entries[i][0]))
  return {
    unit,
    byDevice,
    buckets: entries.map(([t, kwh]) => ({ t, kwh, anomaly: flagged.has(t) })),
  }
}
