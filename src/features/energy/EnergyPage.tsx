import { useMemo, useState } from 'react'
import { initialDevices } from '../../data/devices'
import { aggregate } from './aggregate'
import { DeviceUsageChart } from './DeviceUsageChart'
import { HistoryChart } from './HistoryChart'
import { generateHistory } from './history'
import { LiveChart } from './LiveChart'
import { customRange, presetRange, toDateInput, type Preset } from './range'

const PRESETS: { id: Preset; label: string }[] = [
  { id: '24h', label: 'Last 24 hours' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
]

export function EnergyPage() {
  // Made once per visit; the same seed keeps the shape of the data stable.
  const [{ points }] = useState(() => generateHistory(initialDevices, Date.now()))
  const first = points[0].t
  const end = points.at(-1)!.t + 3_600_000

  const [preset, setPreset] = useState<Preset | 'custom'>('7d')
  const [from, setFrom] = useState(() => toDateInput(presetRange('7d', end).from))
  const [to, setTo] = useState(() => toDateInput(end))

  const choose = (next: Preset) => {
    const range = presetRange(next, end)
    setPreset(next)
    setFrom(toDateInput(range.from))
    setTo(toDateInput(range.to))
  }

  const range = preset === 'custom' ? customRange(from, to, first, end) : presetRange(preset, end)
  const rangeFrom = range?.from
  const rangeTo = range?.to
  const data = useMemo(
    () => (rangeFrom === undefined || rangeTo === undefined ? null : aggregate(points, rangeFrom, rangeTo)),
    [points, rangeFrom, rangeTo],
  )
  const total = data ? Object.values(data.byDevice).reduce((a, b) => a + b, 0) : 0

  const button = 'btn'
  const field = 'text-sm'

  return (
    <>
      <h1>Energy</h1>
      <div className="mt-6">
        <LiveChart />
      </div>

      <section aria-labelledby="history-heading" className="panel mt-6">
        <h2 id="history-heading">
          History
        </h2>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          {PRESETS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={preset === id} onClick={() => choose(id)} className={button}>
              {label}
            </button>
          ))}
          <label className="flex flex-col gap-1 text-sm font-semibold">
            From
            <input
              type="date"
              value={from}
              min={toDateInput(first)}
              max={to || toDateInput(end)}
              onChange={(e) => {
                setFrom(e.target.value)
                setPreset('custom')
              }}
              className={field}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            To
            <input
              type="date"
              value={to}
              min={from || toDateInput(first)}
              max={toDateInput(end)}
              onChange={(e) => {
                setTo(e.target.value)
                setPreset('custom')
              }}
              className={field}
            />
          </label>
        </div>

        {data ? (
          <>
            <p className="muted mt-4">
              {total.toFixed(1)} kWh in total, shown per {data.unit}.
            </p>
            <div className="mt-3">
              <HistoryChart data={data} />
            </div>
          </>
        ) : (
          <p role="alert" className="chip chip-loud mt-4 h-auto min-h-8 whitespace-normal py-1">
            Choose a start date that is on or before the end date.
          </p>
        )}
      </section>

      {data && (
        <section aria-labelledby="devices-heading" className="panel mt-6">
          <h2 id="devices-heading">
            Usage by device
          </h2>
          <div className="mt-3">
            <DeviceUsageChart devices={initialDevices} byDevice={data.byDevice} />
          </div>
        </section>
      )}
    </>
  )
}
