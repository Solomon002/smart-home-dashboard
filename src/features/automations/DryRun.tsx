import { useState } from 'react'
import type { Device } from '../../types/device'
import { deviceLabel, evaluate, findConflicts, momentOf, stateOf, stateWord, toMinutes, DAYS, type Rule } from './engine'
import { card, field } from './ui'

/** Pretend readings typed by the user, keyed by device id. Anything missing uses the live value. */
interface Override {
  online?: boolean
  state?: boolean
  temperature?: number
  power?: number
}

function applyOverride(device: Device, o: Override | undefined): Device {
  if (!o) return device
  const next = { ...device, online: o.online ?? device.online, powerW: o.power ?? device.powerW }
  const state = o.state ?? stateOf(device)
  if (next.type === 'thermostat') next.currentTemp = o.temperature ?? next.currentTemp
  if (next.type === 'light') next.on = state
  if (next.type === 'lock') next.locked = state
  if (next.type === 'camera') next.recording = state
  return next
}

const pad = (n: number) => String(n).padStart(2, '0')

export function DryRun({ rules, devices }: { rules: Rule[]; devices: Device[] }) {
  const [now] = useState(() => momentOf(new Date()))
  const [day, setDay] = useState(now.day)
  const [time, setTime] = useState(`${pad(Math.floor(now.minutes / 60))}:${pad(now.minutes % 60)}`)
  const [overrides, setOverrides] = useState<Record<string, Override>>({})

  const simulated = devices.map((d) => applyOverride(d, overrides[d.id]))
  const results = rules.map((rule) => evaluate(rule, simulated, { day, minutes: toMinutes(time || '00:00') }))
  const conflicts = findConflicts(results, simulated)
  const firing = results.filter((r) => r.fires).length

  // Only offer what-if inputs for readings that some condition actually looks at.
  const inputs = new Map(rules.flatMap((r) => r.conditions).map((c) => [`${c.deviceId}:${c.type}`, c]))
  const override = (id: string, patch: Override) => setOverrides((o) => ({ ...o, [id]: { ...o[id], ...patch } }))

  return (
    <section className={`${card} space-y-4 text-sm`} aria-label="Dry run">
      <div>
        <h2 className="text-lg font-medium">Dry run</h2>
        <p className="text-slate-500">See what your rules would do. Nothing is sent to any device.</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          Day
          <select value={day} onChange={(e) => setDay(Number(e.target.value))} className={field}>
            {DAYS.map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Time
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
        </label>
        {[...inputs.values()].map((condition) => {
          const device = simulated.find((d) => d.id === condition.deviceId)
          if (!device) return null
          const name = deviceLabel(device)
          const key = `${condition.deviceId}:${condition.type}`

          if (condition.type === 'temperature' || condition.type === 'power') {
            const isPower = condition.type === 'power'
            const value = isPower ? device.powerW : device.type === 'thermostat' ? device.currentTemp : 0
            const label = `${name} ${isPower ? 'power (W)' : 'temperature (°C)'}`
            return (
              <label key={key} className="flex flex-col gap-1">
                {label}
                <input
                  type="number"
                  value={Math.round(value * 10) / 10}
                  onChange={(e) =>
                    override(device.id, {
                      [condition.type]: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                  className={`w-28 ${field}`}
                />
              </label>
            )
          }

          const checked = condition.type === 'online' ? device.online : stateOf(device)
          const word = condition.type === 'online' ? 'online' : stateWord(device.type)
          return (
            <label key={key} className="flex items-center gap-1 py-1">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => override(device.id, { [condition.type]: e.target.checked })}
              />
              {name} is {word}
            </label>
          )
        })}
        {Object.keys(overrides).length > 0 && (
          <button type="button" className={field} onClick={() => setOverrides({})}>
            Use live values
          </button>
        )}
      </div>

      {rules.length === 0 ? (
        <p>Save a rule to try it here.</p>
      ) : (
        <>
          <p aria-live="polite" className="font-medium">
            {firing} of {rules.length} {rules.length === 1 ? 'rule' : 'rules'} would fire.
          </p>
          {conflicts.map((conflict) => (
            <p key={conflict} role="alert" className="text-amber-700 dark:text-amber-300">
              Conflict: {conflict}
            </p>
          ))}
          <ul className="space-y-3">
            {results.map((result) => (
              <li key={result.rule.id} className={card} aria-label={`Result for ${result.rule.name}`}>
                <h3 className="font-medium">
                  {result.rule.name}: {result.fires ? 'would fire' : 'would not fire'}
                </h3>
                <ul className="mt-1">
                  {result.rule.window && (
                    <li>
                      {result.windowOpen ? '✓' : '✗'} Time is inside {result.rule.window.from}–{result.rule.window.to}
                    </li>
                  )}
                  {result.conditions.map((c, i) => (
                    <li key={i}>
                      {c.passed ? '✓' : '✗'} {c.text}
                      {c.note && <span className="text-slate-500"> ({c.note})</span>}
                    </li>
                  ))}
                </ul>
                {result.fires && (
                  <ul className="mt-2 border-t border-slate-200 pt-2 dark:border-slate-700">
                    {result.actions.map((a, i) => (
                      <li key={i}>
                        → {a.text} <span className="text-slate-500">({a.outcome})</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
