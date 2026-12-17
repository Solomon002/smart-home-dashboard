import { useVirtualizer } from '@tanstack/react-virtual'
import { useDeferredValue, useMemo, useRef, useState } from 'react'
import { roomLabel, rooms } from '../../data/devices'
import { useEventLog, type LogEntry, type LogKind, type LogLevel } from '../../stores/eventLog'
import { filterEntries, isFiltering, noFilters, type LogFilters } from './filter'

const ROW_HEIGHT = 36
const LEVELS: LogLevel[] = ['info', 'warn', 'error']
const KINDS: LogKind[] = ['telemetry', 'connectivity', 'command']

const levelStyle: Record<LogLevel, string> = {
  info: 'chip',
  warn: 'chip chip-on',
  error: 'chip chip-loud',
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
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1>Event log</h1>
        <p className="muted" aria-live="polite">
          Showing {rows.length.toLocaleString()} of {source.length.toLocaleString()} events
        </p>
      </div>

      <div className="panel flex flex-wrap items-end gap-x-4 gap-y-4 p-5">
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm font-semibold">
          Search
          <input
            type="search"
            value={filters.text}
            onChange={(e) => set({ text: e.target.value })}
            placeholder="Device, room or message"
            className=""
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          Room
          <select
            value={filters.room}
            onChange={(e) => set({ room: e.target.value })}
            className=""
          >
            <option value="">All rooms</option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          From
          <input
            type="date"
            onChange={(e) => set({ fromMs: dateMs(e.target.value, false) })}
            className=""
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          To
          <input
            type="date"
            onChange={(e) => set({ toMs: dateMs(e.target.value, true) })}
            className=""
          />
        </label>

        <fieldset className="flex flex-col gap-1 text-sm">
          <legend className="mb-1 font-semibold">Level</legend>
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

        <fieldset className="flex flex-col gap-1 text-sm">
          <legend className="mb-1 font-semibold">Type</legend>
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
            className="btn"
          >
            {frozen ? 'Resume live' : 'Pause live'}
          </button>
          {isFiltering(filters) && (
            <button
              type="button"
              onClick={() => setFilters(noFilters)}
              className="btn"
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
        className="panel overflow-hidden p-0"
      >
        <div
          role="row"
          className="grid grid-cols-[4.75rem_3.25rem_1fr] gap-3 border-b border-rule bg-paper-2 px-4 py-3 text-sm font-semibold text-muted md:grid-cols-[9.5rem_4.5rem_12rem_7rem_1fr]"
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
            <p className="muted p-4">No events match these filters.</p>
          ) : (
            <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
              {virtualizer.getVirtualItems().map((item) => {
                const e = rows[item.index]
                return (
                  <div
                    key={item.key}
                    role="row"
                    aria-rowindex={item.index + 2}
                    className="absolute left-0 grid w-full grid-cols-[4.75rem_3.25rem_1fr] items-center gap-3 border-b border-rule px-4 text-sm md:grid-cols-[9.5rem_4.5rem_12rem_7rem_1fr]"
                    style={{ height: ROW_HEIGHT, transform: `translateY(${item.start}px)` }}
                  >
                    <span role="cell" className="tabular-nums text-muted">
                      <span className="md:hidden">{clockFormat.format(e.t)}</span>
                      <span className="hidden md:inline">{timeFormat.format(e.t)}</span>
                    </span>
                    <span role="cell">
                      <span className={`min-h-6 px-2 text-sm ${levelStyle[e.level]}`}>{e.level}</span>
                    </span>
                    <span role="cell" className="hidden truncate md:block">
                      {e.deviceName}
                    </span>
                    <span role="cell" className="hidden truncate md:block">
                      {roomLabel(e.room)}
                    </span>
                    <span role="cell" className="truncate" title={`${e.deviceName}: ${e.message}`}>
                      {/* Two short lines on phones, where the device column is hidden. */}
                      <span className="block truncate text-xs leading-4 text-muted md:hidden">{e.deviceName}</span>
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
      className="btn min-h-9 rounded-full capitalize"
    >
      {children}
    </button>
  )
}
