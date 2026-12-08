import { describe, expect, it } from 'vitest'
import { hexToHue, hueToHex } from './color'
import { pointToTemp } from './dial'

describe('pointToTemp', () => {
  it('reads the top of the dial as the middle of the range', () => {
    expect(pointToTemp(0, -50)).toBe(20)
  })

  it('clamps positions in the bottom gap to the nearest end', () => {
    expect(pointToTemp(-1, 50)).toBe(10)
    expect(pointToTemp(1, 50)).toBe(30)
  })
})

describe('color conversion', () => {
  it('round-trips a hue', () => {
    expect(hexToHue(hueToHex(210))).toBe(210)
  })
})
