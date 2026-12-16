import { useVirtualizer } from '@tanstack/react-virtual'
import { useDeferredValue, useMemo, useRef, useState } from 'react'
import { roomLabel, rooms } from '../../data/devices'
import { useEventLog, type LogEntry, type LogKind, type LogLevel } from '../../stores/eventLog'
import { filterEntries, isFiltering, noFilters, type LogFilters } from './filter'

const ROW_HEIGHT = 36
const LEVELS: LogLevel[] = ['info', 'warn', 'error']
const KINDS: LogKind[] = ['telemetry', 'connectivity', 'command']

const levelStyle: Record<LogLevel, string> = {
  info: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  warn: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  error: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
}

const clockFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

const timeFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}

export function EventLogPage() {
  const live = useEventLog((s) => s.entries)
  const [frozen, setFrozen] = useState<LogEntry[] | null>(null)
  const [filters, setFilters] = useState<LogFilters>(noFilters)

  const source = frozen ?? live
  // Typing stays responsive even when the log is huge: the filter runs on a deferred copy.
  const deferred = useDeferredValue(filters)
  const rows = useMemo(() => filterEntries(source, deferred), [source, deferred])

  const scrollRef = useRef<HTMLDivElement>(null)
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
    getItemKey: (index) => rows[index].id,
  })

  const set = (patch: Partial<LogFilters>) => setFilters((f) => ({ ...f, ...patch }))
  const dateMs = (value: string, endOfDay: boolean) =>
    value ? new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}`).getTime() : null

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">Event log</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400" aria-live="polite">
          Showing {rows.length.toLocaleString()} of {source.length.toLocaleString()} events
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
        <label className="flex min-w-48 flex-1 flex-col text-sm">
          Search
          <input
            type="search"
            value={filters.text}
            onChange={(e) => set({ text: e.target.value })}
            placeholder="Device, room or message"
            className="rounded border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-600"
          />
        </label>

        <label className="flex flex-col text-sm">
          Room
          <select
            value={filters.room}
            onChange={(e) => set({ room: e.target.value })}
            className="rounded border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-600 dark:bg-slate-900"
          >
            <option value="">All rooms</option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col text-sm">
          From
          <input
            type="date"
            onChange={(e) => set({ fromMs: dateMs(e.target.value, false) })}
            className="rounded border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-600"
          />
        </label>
        <label className="flex flex-col text-sm">
          To
          <input
            type="date"
            onChange={(e) => set({ toMs: dateMs(e.target.value, true) })}
            className="rounded border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-600"
          />
        </label>

        <fieldset className="flex flex-col text-sm">
          <legend className="mb-1">Level</legend>
          <div className="flex gap-1">
            {LEVELS.map((level) => (
              <ChipButton
                key={level}
                pressed={filters.levels.includes(level)}
                onClick={() => set({ levels: toggle(filters.levels, level) })}
              >
                {level}
              </ChipButton>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col text-sm">
          <legend className="mb-1">Type</legend>
          <div className="flex gap-1">
            {KINDS.map((kind) => (
              <ChipButton
                key={kind}
                pressed={filters.kinds.includes(kind)}
                onClick={() => set({ kinds: toggle(filters.kinds, kind) })}
              >
                {kind}
              </ChipButton>
            ))}
          </div>
        </fieldset>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFrozen(frozen ? null : live)}
            aria-pressed={frozen !== null}
            className="rounded border border-slate-300 px-3 py-1 text-sm dark:border-slate-600"
          >
            {frozen ? 'Resume live' : 'Pause live'}
          </button>
          {isFiltering(filters) && (
            <button
              type="button"
              onClick={() => setFilters(noFilters)}
              className="rounded border border-slate-300 px-3 py-1 text-sm dark:border-slate-600"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div
        role="table"
        aria-label="Event log"
        aria-rowcount={rows.length}
        className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
      >
        <div
          role="row"
          className="grid grid-cols-[4.75rem_3.25rem_1fr] gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium uppercase text-slate-500 md:grid-cols-[9.5rem_4.5rem_12rem_7rem_1fr] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
        >
          <span role="columnheader">Time</span>
          <span role="columnheader">Level</span>
          <span role="columnheader" className="hidden md:block">
            Device
          </span>
          <span role="columnheader" className="hidden md:block">
            Room
          </span>
          <span role="columnheader">Message</span>
        </div>

        {/* A fixed height is what makes virtualization work: only rows inside it are drawn. */}
        <div ref={scrollRef} className="relative h-[60vh] min-h-80 overflow-auto">
          {rows.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">No events match these filters.</p>
          ) : (
            <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
              {virtualizer.getVirtualItems().map((item) => {
                const e = rows[item.index]
                return (
                  <div
                    key={item.key}
                    role="row"
                    aria-rowindex={item.index + 2}
                    className="absolute left-0 grid w-full grid-cols-[4.75rem_3.25rem_1fr] items-center gap-3 border-b border-slate-100 px-3 text-sm md:grid-cols-[9.5rem_4.5rem_12rem_7rem_1fr] dark:border-slate-800"
                    style={{ height: ROW_HEIGHT, transform: `translateY(${item.start}px)` }}
                  >
                    <span role="cell" className="tabular-nums text-slate-600 dark:text-slate-400">
                      <span className="md:hidden">{clockFormat.format(e.t)}</span>
                      <span className="hidden md:inline">{timeFormat.format(e.t)}</span>
                    </span>
                    <span role="cell">
                      <span className={`rounded px-1.5 py-0.5 text-xs ${levelStyle[e.level]}`}>{e.level}</span>
                    </span>
                    <span role="cell" className="hidden truncate md:block">
                      {e.deviceName}
                    </span>
                    <span role="cell" className="hidden truncate md:block">
                      {roomLabel(e.room)}
                    </span>
                    <span role="cell" className="truncate" title={`${e.deviceName}: ${e.message}`}>
                      {/* Two short lines on phones, where the device column is hidden. */}
                      <span className="block truncate text-xs leading-4 text-slate-500 md:hidden">{e.deviceName}</span>
                      <span className="block truncate text-xs leading-4 md:text-sm">{e.message}</span>
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function ChipButton({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs capitalize ${
        pressed
          ? 'border-blue-600 bg-blue-600 text-white'
          : 'border-slate-300 dark:border-slate-600'
      }`}
    >
      {children}
    </button>
  )
}
