import { useState, type FormEvent } from 'react'
import type { Device, DevicePatch } from '../../types/device'
import { actions as deviceActions } from '../controls/actions'
import { MAX_TEMP, MIN_TEMP, STEP } from '../controls/dial'
import {
  conditionTypes,
  DAYS,
  deviceLabel,
  isNumeric,
  stateWord,
  validateRule,
  type Condition,
  type ConditionType,
  type Rule,
  type RuleAction,
} from './engine'
import { field } from './ui'

type Draft = Omit<Rule, 'id'>

const TYPE_LABELS: Record<ConditionType, string> = {
  temperature: 'temperature',
  power: 'power draw',
  online: 'connection',
  state: 'state',
}

function newCondition(device: Device, type = conditionTypes(device)[0]): Condition {
  const deviceId = device.id
  if (type === 'temperature') return { deviceId, type, op: 'above', value: 24 }
  if (type === 'power') return { deviceId, type, op: 'above', value: 50 }
  return { deviceId, type, value: true }
}

function newAction(device: Device): RuleAction {
  const patch: DevicePatch = device.type === 'thermostat' ? { targetTemp: 21 } : deviceActions[device.type][0].patch
  return { deviceId: device.id, patch }
}

interface Props {
  devices: Device[]
  initial: Draft
  editing: boolean
  onSave: (draft: Draft) => void
  onCancel: () => void
}

export function RuleEditor({ devices, initial, editing, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState<Draft>(initial)
  const [error, setError] = useState<string | null>(null)
  const set = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }))
    setError(null)
  }
  const find = (id: string) => devices.find((d) => d.id === id) ?? devices[0]

  const setCondition = (index: number, next: Condition) =>
    set({ conditions: draft.conditions.map((c, i) => (i === index ? next : c)) })
  const setAction = (index: number, next: RuleAction) =>
    set({ actions: draft.actions.map((a, i) => (i === index ? next : a)) })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const problem = validateRule(draft)
    if (problem) setError(problem)
    else onSave({ ...draft, name: draft.name.trim() })
  }

  const deviceOptions = devices.map((d) => (
    <option key={d.id} value={d.id}>
      {deviceLabel(d)}
    </option>
  ))
  const window = draft.window

  return (
    <form onSubmit={submit} noValidate className="panel space-y-5 text-sm" aria-label="Rule builder">
      <h2>{editing ? 'Edit rule' : 'New rule'}</h2>

      <label className="flex flex-col gap-1 font-semibold">
        Name
        <input value={draft.name} onChange={(e) => set({ name: e.target.value })} className={field} />
      </label>

      <fieldset className="space-y-2">
        <legend className="mb-1 font-semibold">
          If{' '}
          <select
            aria-label="Match"
            value={draft.match}
            onChange={(e) => set({ match: e.target.value as Draft['match'] })}
            className={field}
          >
            <option value="all">all</option>
            <option value="any">any</option>
          </select>{' '}
          of these are true
        </legend>
        {draft.conditions.map((condition, i) => {
          const device = find(condition.deviceId)
          const label = `Condition ${i + 1}`
          return (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <select
                aria-label={`${label} device`}
                value={condition.deviceId}
                onChange={(e) => setCondition(i, newCondition(find(e.target.value)))}
                className={field}
              >
                {deviceOptions}
              </select>
              <select
                aria-label={`${label} reading`}
                value={condition.type}
                onChange={(e) => setCondition(i, newCondition(device, e.target.value as ConditionType))}
                className={field}
              >
                {conditionTypes(device).map((type) => (
                  <option key={type} value={type}>
                    {TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
              {isNumeric(condition) ? (
                <>
                  <select
                    aria-label={`${label} comparison`}
                    value={condition.op}
                    onChange={(e) => setCondition(i, { ...condition, op: e.target.value as 'above' | 'below' })}
                    className={field}
                  >
                    <option value="above">is above</option>
                    <option value="below">is below</option>
                  </select>
                  <input
                    type="number"
                    aria-label={`${label} value`}
                    value={Number.isFinite(condition.value) ? condition.value : ''}
                    onChange={(e) =>
                      setCondition(i, { ...condition, value: e.target.value === '' ? NaN : Number(e.target.value) })
                    }
                    className={`w-24 ${field}`}
                  />
                  {condition.type === 'power' ? 'W' : '°C'}
                </>
              ) : (
                <select
                  aria-label={`${label} value`}
                  value={String(condition.value)}
                  onChange={(e) => setCondition(i, { ...condition, value: e.target.value === 'true' })}
                  className={field}
                >
                  <option value="true">is {condition.type === 'online' ? 'online' : stateWord(device.type)}</option>
                  <option value="false">
                    is {condition.type === 'online' ? 'offline' : `not ${stateWord(device.type)}`}
                  </option>
                </select>
              )}
              <button
                type="button"
                className="link-btn"
                aria-label={`Remove ${label.toLowerCase()}`}
                onClick={() => set({ conditions: draft.conditions.filter((_, x) => x !== i) })}
              >
                Remove
              </button>
            </div>
          )
        })}
        <button type="button" className="btn"
          onClick={() => set({ conditions: [...draft.conditions, newCondition(devices[0])] })}
        >
          Add condition
        </button>
      </fieldset>

      <fieldset className="space-y-2">
        <label className="flex min-h-10 items-center gap-2 font-semibold">
          <input
            type="checkbox"
            checked={window !== null}
            onChange={(e) =>
              set({ window: e.target.checked ? { from: '22:00', to: '06:00', days: [0, 1, 2, 3, 4, 5, 6] } : null })
            }
          />
          Only during a time window
        </label>
        {window && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="time"
                aria-label="Window from"
                value={window.from}
                onChange={(e) => set({ window: { ...window, from: e.target.value } })}
                className={field}
              />
              to
              <input
                type="time"
                aria-label="Window to"
                value={window.to}
                onChange={(e) => set({ window: { ...window, to: e.target.value } })}
                className={field}
              />
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {DAYS.map((day, i) => (
                <label key={day} className="flex min-h-8 items-center gap-1">
                  <input
                    type="checkbox"
                    checked={window.days.includes(i)}
                    onChange={() =>
                      set({
                        window: {
                          ...window,
                          days: window.days.includes(i)
                            ? window.days.filter((d) => d !== i)
                            : [...window.days, i].sort(),
                        },
                      })
                    }
                  />
                  {day}
                </label>
              ))}
            </div>
            <p className="muted">An end time earlier than the start runs past midnight.</p>
          </>
        )}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-1 font-semibold">Then</legend>
        {draft.actions.map((action, i) => {
          const device = find(action.deviceId)
          const label = `Action ${i + 1}`
          return (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <select
                aria-label={`${label} device`}
                value={action.deviceId}
                onChange={(e) => setAction(i, newAction(find(e.target.value)))}
                className={field}
              >
                {deviceOptions}
              </select>
              {device.type === 'thermostat' ? (
                <>
                  set to
                  <input
                    type="number"
                    aria-label={`${label} temperature`}
                    min={MIN_TEMP}
                    max={MAX_TEMP}
                    step={STEP}
                    value={Number.isFinite(action.patch.targetTemp) ? action.patch.targetTemp : ''}
                    onChange={(e) =>
                      setAction(i, {
                        ...action,
                        patch: { targetTemp: e.target.value === '' ? NaN : Number(e.target.value) },
                      })
                    }
                    className={`w-24 ${field}`}
                  />
                  °C
                </>
              ) : (
                <select
                  aria-label={`${label} command`}
                  value={JSON.stringify(action.patch)}
                  onChange={(e) => setAction(i, { ...action, patch: JSON.parse(e.target.value) as DevicePatch })}
                  className={field}
                >
                  {deviceActions[device.type].map((a) => (
                    <option key={a.label} value={JSON.stringify(a.patch)}>
                      {a.label}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                className="link-btn"
                aria-label={`Remove ${label.toLowerCase()}`}
                onClick={() => set({ actions: draft.actions.filter((_, x) => x !== i) })}
              >
                Remove
              </button>
            </div>
          )
        })}
        <button type="button" className="btn" onClick={() => set({ actions: [...draft.actions, newAction(devices[0])] })}>
          Add action
        </button>
      </fieldset>

      {error && (
        <p role="alert" className="chip chip-loud h-auto min-h-8 whitespace-normal py-1">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-primary">
          {editing ? 'Update rule' : 'Save rule'}
        </button>
        {editing && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
