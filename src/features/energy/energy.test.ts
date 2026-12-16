import { describe, expect, it } from 'vitest'
import { initialDevices } from '../../data/devices'
import { aggregate, hourlySurgeTimes } from './aggregate'
import { findSurges } from './anomalies'
import { generateHistory, HOUR } from './history'

const END = new Date(2026, 11, 9, 12).getTime()

describe('findSurges', () => {
  it('flags a spike but not ordinary variation', () => {
    const values = [1, 1.1, 0.9, 1, 1.2, 0.8, 1, 1.1, 9, 1]
    expect(findSurges(values)).toEqual([8])
  })

  it('returns nothing for flat data or too little data', () => {
    expect(findSurges(Array(20).fill(1))).toEqual([])
    expect(findSurges([1, 50])).toEqual([])
  })
})

describe('generateHistory', () => {
  it('gives the same result for the same seed', () => {
    expect(generateHistory(initialDevices, END)).toEqual(generateHistory(initialDevices, END))
  })

  it('covers 30 days of whole hours', () => {
    const { points } = generateHistory(initialDevices, END)
    expect(points).toHaveLength(30 * 24)
    expect(points.at(-1)!.t).toBe(END - HOUR)
  })
})

describe('aggregate', () => {
  const { points, surgeTimes } = generateHistory(initialDevices, END)
  const to = END

  it('uses hours for a day and days for a month', () => {
    expect(aggregate(points, to - 24 * HOUR, to).unit).toBe('hour')
    expect(aggregate(points, to - 30 * 24 * HOUR, to).unit).toBe('day')
  })

  it('flags every injected surge by day', () => {
    const { buckets } = aggregate(points, to - 30 * 24 * HOUR, to)
    const flagged = buckets.filter((b) => b.anomaly).map((b) => b.t)
    for (const time of surgeTimes) {
      expect(flagged).toContain(new Date(time).setHours(0, 0, 0, 0))
    }
    expect(flagged.length).toBeLessThanOrEqual(surgeTimes.length + 1)
  })

  it('flags every injected surge by hour, and little else', () => {
    const flagged = hourlySurgeTimes(points)
    for (const time of surgeTimes) expect(flagged.has(time)).toBe(true)
    expect(flagged.size).toBeLessThanOrEqual(surgeTimes.length + 2)
  })

  it('marks the surge in an hourly range', () => {
    const time = surgeTimes[0]
    const { buckets } = aggregate(points, time - 5 * HOUR, time + 5 * HOUR)
    expect(buckets.filter((b) => b.anomaly).map((b) => b.t)).toEqual([time])
  })

  it('totals per device across the range', () => {
    const { byDevice } = aggregate(points, to - 24 * HOUR, to)
    expect(Object.keys(byDevice).sort()).toEqual(initialDevices.map((d) => d.id).sort())
  })
})
