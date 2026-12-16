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

  const button = 'rounded-md border px-3 py-1.5 text-sm aria-pressed:bg-slate-900 aria-pressed:text-white dark:aria-pressed:bg-slate-100 dark:aria-pressed:text-slate-900 border-slate-300 dark:border-slate-700'
  const field = 'rounded-md border border-slate-300 bg-transparent px-2 py-1 text-sm dark:border-slate-700'

  return (
    <>
      <h1 className="text-2xl font-semibold">Energy</h1>
      <div className="mt-6">
        <LiveChart />
      </div>

      <section aria-labelledby="history-heading" className="mt-6 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
        <h2 id="history-heading" className="text-lg font-medium">
          History
        </h2>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          {PRESETS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={preset === id} onClick={() => choose(id)} className={button}>
              {label}
            </button>
          ))}
          <label className="text-sm">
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
              className={`ml-1 ${field}`}
            />
          </label>
          <label className="text-sm">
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
              className={`ml-1 ${field}`}
            />
          </label>
        </div>

        {data ? (
          <>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              {total.toFixed(1)} kWh in total, shown per {data.unit}.
            </p>
            <div className="mt-3">
              <HistoryChart data={data} />
            </div>
          </>
        ) : (
          <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
            Choose a start date that is on or before the end date.
          </p>
        )}
      </section>

      {data && (
        <section aria-labelledby="devices-heading" className="mt-6 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
          <h2 id="devices-heading" className="text-lg font-medium">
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
