import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { initialDevices } from '../../data/devices'
import { useEventLog, type LogEntry } from '../../stores/eventLog'
import { EventLogPage } from './EventLogPage'
import { filterEntries, noFilters } from './filter'
import { generateLog } from './seed'

const entry = (id: number, patch: Partial<LogEntry> = {}): LogEntry => ({
  id,
  t: id * 1000,
  level: 'info',
  kind: 'telemetry',
  deviceId: 'light-living',
  deviceName: 'Ceiling light',
  room: 'living-room',
  message: 'Power draw 9.0 W',
  ...patch,
})

describe('generateLog', () => {
  it('is repeatable and ordered oldest first', () => {
    const a = generateLog(initialDevices, 1_000_000_000, 500)
    const b = generateLog(initialDevices, 1_000_000_000, 500)
    expect(a).toEqual(b)
    expect(a).toHaveLength(500)
    expect(a.every((e, i) => i === 0 || e.t >= a[i - 1].t)).toBe(true)
  })
})

describe('filterEntries', () => {
  const log = [
    entry(1),
    entry(2, { level: 'error', kind: 'command', message: 'Set on = true failed' }),
    entry(3, { room: 'kitchen', deviceName: 'Kitchen light' }),
    entry(4, { level: 'warn', kind: 'connectivity', message: 'Went offline' }),
  ]

  it('returns newest first', () => {
    expect(filterEntries(log, noFilters).map((e) => e.id)).toEqual([4, 3, 2, 1])
  })

  it('combines level, kind, room and text filters', () => {
    expect(filterEntries(log, { ...noFilters, levels: ['error'] }).map((e) => e.id)).toEqual([2])
    expect(filterEntries(log, { ...noFilters, kinds: ['connectivity'] }).map((e) => e.id)).toEqual([4])
    expect(filterEntries(log, { ...noFilters, room: 'kitchen' }).map((e) => e.id)).toEqual([3])
    expect(filterEntries(log, { ...noFilters, text: 'kitchen power' }).map((e) => e.id)).toEqual([3])
    expect(filterEntries(log, { ...noFilters, text: 'nothing like this' })).toEqual([])
  })

  it('filters by time range', () => {
    expect(filterEntries(log, { ...noFilters, fromMs: 2000, toMs: 3000 }).map((e) => e.id)).toEqual([3, 2])
  })

  it('does not change the log it was given', () => {
    const copy = [...log]
    filterEntries(log, { ...noFilters, levels: ['warn'] })
    expect(log).toEqual(copy)
  })

  it('handles 50,000 entries quickly', () => {
    const big = generateLog(initialDevices, Date.now(), 50_000)
    const start = performance.now()
    filterEntries(big, { ...noFilters, text: 'offline', levels: ['warn'] })
    expect(performance.now() - start).toBeLessThan(500)
  })
})

describe('EventLogPage', () => {
  beforeAll(() => {
    // jsdom has no layout, so give the scroll area a size for the virtual list.
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
  })

  afterEach(() => {
    useEventLog.setState({ entries: generateLog(initialDevices, Date.now(), 12_000), nextId: 12_001 })
  })

  it('renders only a small window of a 12,000-row log', async () => {
    render(
      <MemoryRouter>
        <EventLogPage />
      </MemoryRouter>,
    )
    expect(screen.getByText(/Showing 12,000 of 12,000 events/)).toBeInTheDocument()
    await screen.findAllByRole('cell', {}, { timeout: 3000 })
    const rendered = screen.getAllByRole('row').length
    expect(rendered).toBeGreaterThan(1)
    expect(rendered).toBeLessThan(60)
  })

  it('filters by level and can clear the filters', async () => {
    render(
      <MemoryRouter>
        <EventLogPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'error' }))
    expect(await screen.findByText(/Showing [\d,]+ of 12,000 events/)).not.toHaveTextContent('Showing 12,000')
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(await screen.findByText(/Showing 12,000 of 12,000/)).toBeInTheDocument()
  })

  it('freezes the list while paused', async () => {
    render(
      <MemoryRouter>
        <EventLogPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Pause live' }))
    act(() => useEventLog.getState().append({
      t: Date.now(),
      level: 'info',
      kind: 'telemetry',
      deviceId: 'light-living',
      deviceName: 'Ceiling light',
      room: 'living-room',
      message: 'new',
    }))
    expect(screen.getByText(/Showing 12,000 of 12,000/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Resume live' }))
    expect(await screen.findByText(/Showing 12,001 of 12,001/)).toBeInTheDocument()
  })
})
