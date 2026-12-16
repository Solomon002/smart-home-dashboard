import { create } from 'zustand'
import { initialDevices } from '../data/devices'
import { generateLog } from '../features/events/seed'

export type LogLevel = 'info' | 'warn' | 'error'
export type LogKind = 'telemetry' | 'connectivity' | 'command'

export interface LogEntry {
  id: number
  t: number
  level: LogLevel
  kind: LogKind
  deviceId: string
  deviceName: string
  room: string
  message: string
}

export type NewLogEntry = Omit<LogEntry, 'id'>

/** Oldest entries are dropped past this, so the log cannot grow forever. */
export const MAX_ENTRIES = 50_000
export const SEED_COUNT = 12_000

interface EventLogState {
  entries: LogEntry[] // oldest first
  nextId: number
  append: (entry: NewLogEntry) => void
  clear: () => void
}

const seeded = generateLog(initialDevices, Date.now(), SEED_COUNT)

export const useEventLog = create<EventLogState>()((set) => ({
  entries: seeded,
  nextId: seeded.length + 1,
  append: (entry) =>
    set(({ entries, nextId }) => {
      const next = [...entries, { ...entry, id: nextId }]
      return { entries: next.length > MAX_ENTRIES ? next.slice(next.length - MAX_ENTRIES) : next, nextId: nextId + 1 }
    }),
  clear: () => set({ entries: [] }),
}))
