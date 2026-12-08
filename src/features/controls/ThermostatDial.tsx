import type { KeyboardEvent, PointerEvent } from 'react'
import { clampTemp, MAX_TEMP, MIN_TEMP, pointToTemp, START_ANGLE, STEP, tempToAngle } from './dial'
import { useDebouncedCommit } from './useDebouncedCommit'

const RADIUS = 52

function point(angle: number) {
  const radians = (angle * Math.PI) / 180
  return `${64 + RADIUS * Math.sin(radians)} ${64 - RADIUS * Math.cos(radians)}`
}

function arc(from: number, to: number) {
  return `M ${point(from)} A ${RADIUS} ${RADIUS} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`
}

interface Props {
  label: string
  value: number
  disabled: boolean
  onCommit: (temp: number) => void
}

export function ThermostatDial({ label, value, disabled, onCommit }: Props) {
  const [temp, setTemp] = useDebouncedCommit(value, onCommit)
  const angle = tempToAngle(temp)

  const fromPointer = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    setTemp(pointToTemp(event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const steps: Record<string, number> = {
      ArrowUp: temp + STEP,
      ArrowRight: temp + STEP,
      ArrowDown: temp - STEP,
      ArrowLeft: temp - STEP,
      Home: MIN_TEMP,
      End: MAX_TEMP,
    }
    if (disabled || !(event.key in steps)) return
    event.preventDefault()
    setTemp(clampTemp(steps[event.key]))
  }

  return (
    <svg
      viewBox="0 0 128 128"
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={MIN_TEMP}
      aria-valuemax={MAX_TEMP}
      aria-valuenow={temp}
      aria-valuetext={`${temp} degrees Celsius`}
      aria-disabled={disabled}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        if (disabled) return
        event.currentTarget.setPointerCapture(event.pointerId)
        fromPointer(event)
      }}
      onPointerMove={(event) => {
        if (!disabled && event.currentTarget.hasPointerCapture(event.pointerId)) fromPointer(event)
      }}
      className={`mx-auto w-40 touch-none ${disabled ? 'opacity-40' : 'cursor-pointer'}`}
    >
      <path d={arc(START_ANGLE, -START_ANGLE)} fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-slate-200 dark:stroke-slate-700" />
      {angle > START_ANGLE && (
        <path d={arc(START_ANGLE, angle)} fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-orange-500" />
      )}
      <text x="64" y="70" textAnchor="middle" className="fill-current text-xl font-semibold">
        {temp.toFixed(1)}°
      </text>
    </svg>
  )
}
