const SATURATION = 1
const LIGHTNESS = 0.7

export function hueToHex(hue: number): string {
  const chroma = SATURATION * Math.min(LIGHTNESS, 1 - LIGHTNESS)
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12
    const value = LIGHTNESS - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(value * 255).toString(16).padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

export function hexToHue(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const max = Math.max(r, g, b)
  const range = max - Math.min(r, g, b)
  if (range === 0) return 0
  const sector = max === r ? (g - b) / range : max === g ? (b - r) / range + 2 : (r - g) / range + 4
  return Math.round(sector * 60 + 360) % 360
}
