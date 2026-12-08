export const MIN_TEMP = 10
export const MAX_TEMP = 30
export const STEP = 0.5

// The dial covers 270 degrees, measured clockwise from 12 o'clock, with the gap at the bottom.
export const START_ANGLE = -135
export const SWEEP = 270

export function clampTemp(temp: number): number {
  return Math.min(MAX_TEMP, Math.max(MIN_TEMP, Math.round(temp / STEP) * STEP))
}

export function tempToAngle(temp: number): number {
  return START_ANGLE + ((temp - MIN_TEMP) / (MAX_TEMP - MIN_TEMP)) * SWEEP
}

/** Converts a pointer position, relative to the dial's centre, into a temperature. */
export function pointToTemp(dx: number, dy: number): number {
  const angle = (Math.atan2(dx, -dy) * 180) / Math.PI
  return clampTemp(MIN_TEMP + ((angle - START_ANGLE) / SWEEP) * (MAX_TEMP - MIN_TEMP))
}
