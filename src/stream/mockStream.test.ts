import { afterEach, describe, expect, it, vi } from 'vitest'
import { initialDevices } from '../data/devices'
import { applyEvent } from './events'
import { nextEvent, startMockStream } from './mockStream'

/** Returns the given numbers in order, in place of Math.random. */
const sequence = (...values: number[]) => () => values.shift() ?? 0.5

const thermostat = initialDevices.find((d) => d.id === 'thermo-living')!
const offline = initialDevices.find((d) => !d.online)!

describe('nextEvent', () => {
  it('only sends connectivity events for an offline device', () => {
    expect(nextEvent([offline], sequence(0, 0.1), 1)).toMatchObject({ kind: 'connectivity', online: true })
  })

  it('moves a thermostat towards its target', () => {
    const event = nextEvent([thermostat], sequence(0, 0.5, 0.5), 1)
    expect(event).toMatchObject({ kind: 'temperature', value: 21.6 })
  })
})

describe('applyEvent', () => {
  it('zeroes power when a device goes offline, without mutating it', () => {
    const next = applyEvent(thermostat, { kind: 'connectivity', online: false, deviceId: thermostat.id, timestamp: 1 })
    expect(next).toMatchObject({ online: false, powerW: 0 })
    expect(thermostat.online).toBe(true)
  })

  it('ignores events for other devices', () => {
    expect(applyEvent(thermostat, { kind: 'power', watts: 5, deviceId: 'other', timestamp: 1 })).toBe(thermostat)
  })
})

describe('startMockStream', () => {
  afterEach(() => vi.useRealTimers())

  it('emits on each interval until stopped', () => {
    vi.useFakeTimers()
    const onEvent = vi.fn()
    const stop = startMockStream({ getDevices: () => initialDevices, onEvent, intervalMs: 100 })

    vi.advanceTimersByTime(300)
    stop()
    vi.advanceTimersByTime(300)

    expect(onEvent).toHaveBeenCalledTimes(3)
  })
})
