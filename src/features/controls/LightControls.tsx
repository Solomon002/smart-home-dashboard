import type { DevicePatch, Light } from '../../types/device'
import { hexToHue, hueToHex } from './color'
import { useDebouncedCommit } from './useDebouncedCommit'

const presets = [
  { name: 'Warm white', hex: '#ffd9a0' },
  { name: 'Daylight', hex: '#ffffff' },
  { name: 'Amber', hex: '#ffb36b' },
  { name: 'Blue', hex: '#66a3ff' },
  { name: 'Violet', hex: '#c466ff' },
]

interface Props {
  light: Light
  disabled: boolean
  onChange: (patch: DevicePatch) => void
}

export function LightControls({ light, disabled, onChange }: Props) {
  const [brightness, setBrightness] = useDebouncedCommit(light.brightness, (b) => onChange({ brightness: b }))
  const [color, setColor] = useDebouncedCommit(light.color, (c) => onChange({ color: c }))

  return (
    <fieldset disabled={disabled} className="space-y-4 disabled:opacity-40">
      <label className="block text-sm font-semibold">
        Brightness: {brightness}%
        <input
          type="range"
          min={1}
          max={100}
          value={brightness}
          onChange={(e) => setBrightness(Number(e.target.value))}
          className="mt-1 block"
        />
      </label>
      <div className="text-sm">
        <p className="font-semibold">Color</p>
        <div className="mt-2 flex gap-2">
          {presets.map(({ name, hex }) => (
            <button
              key={hex}
              type="button"
              aria-label={name}
              aria-pressed={color === hex}
              onClick={() => setColor(hex)}
              style={{ backgroundColor: hex }}
              className="swatch"
            />
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={359}
          aria-label="Hue"
          value={hexToHue(color)}
          onChange={(e) => setColor(hueToHex(Number(e.target.value)))}
          className="hue-range mt-4 block"
        />
      </div>
    </fieldset>
  )
}
