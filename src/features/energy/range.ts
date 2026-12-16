import { DAY, HOUR } from './history'

export type Preset = '24h' | '7d' | '30d'

export interface DateRange {
  from: number
  to: number
}

const PRESET_MS: Record<Preset, number> = { '24h': DAY, '7d': 7 * DAY, '30d': 30 * DAY }

export function presetRange(preset: Preset, endMs: number): DateRange {
  return { from: endMs - PRESET_MS[preset], to: endMs }
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Formats a time for a date input (yyyy-mm-dd, local time). */
export function toDateInput(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/**
 * Turns two date inputs into a range covering whole days, kept inside the
 * data that exists. Returns null when the dates are missing or the wrong way round.
 */
export function customRange(from: string, to: string, firstMs: number, endMs: number): DateRange | null {
  if (!from || !to) return null
  const start = new Date(`${from}T00:00:00`).getTime()
  const finish = new Date(`${to}T23:59:59.999`).getTime()
  if (Number.isNaN(start) || Number.isNaN(finish) || start > finish) return null
  return { from: Math.max(start, firstMs), to: Math.min(finish, endMs) }
}

export const formatHour = (ms: number) =>
  new Date(ms).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

export const formatDay = (ms: number) => new Date(ms).toLocaleDateString([], { month: 'short', day: 'numeric' })

export { HOUR }
