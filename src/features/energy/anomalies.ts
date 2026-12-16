export function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/**
 * Finds unusually HIGH values, returning their indexes.
 * Uses the median and median absolute deviation, so a few big spikes
 * don't hide themselves by dragging the average up.
 */
export function findSurges(values: number[], threshold = 3.5): number[] {
  if (values.length < 8) return []
  const mid = median(values)
  const mad = median(values.map((v) => Math.abs(v - mid)))
  if (mad === 0) return []
  return values.flatMap((v, i) => (0.6745 * (v - mid)) / mad > threshold ? [i] : [])
}
