import { roomLabel } from '../../data/devices'
import type { LogEntry, LogKind, LogLevel } from '../../stores/eventLog'

export interface LogFilters {
  text: string
  levels: LogLevel[] // empty means all
  kinds: LogKind[] // empty means all
  room: string // '' means all
  fromMs: number | null
  toMs: number | null
}

export const noFilters: LogFilters = { text: '', levels: [], kinds: [], room: '', fromMs: null, toMs: null }

export function isFiltering(f: LogFilters): boolean {
  return (
    f.text.trim() !== '' ||
    f.levels.length > 0 ||
    f.kinds.length > 0 ||
    f.room !== '' ||
    f.fromMs !== null ||
    f.toMs !== null
  )
}

/** Returns matching entries, newest first. One pass over the log; never mutates it. */
export function filterEntries(entries: LogEntry[], f: LogFilters): LogEntry[] {
  const words = f.text.toLowerCase().split(/\s+/).filter(Boolean)
  const result: LogEntry[] = []

  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]
    if (f.levels.length > 0 && !f.levels.includes(e.level)) continue
    if (f.kinds.length > 0 && !f.kinds.includes(e.kind)) continue
    if (f.room !== '' && e.room !== f.room) continue
    if (f.fromMs !== null && e.t < f.fromMs) continue
    if (f.toMs !== null && e.t > f.toMs) continue
    if (words.length > 0) {
      const haystack = `${e.deviceName} ${roomLabel(e.room)} ${e.message}`.toLowerCase()
      if (!words.every((w) => haystack.includes(w))) continue
    }
    result.push(e)
  }
  return result
}
