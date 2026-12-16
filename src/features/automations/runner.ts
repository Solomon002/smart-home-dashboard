import type { Schedule } from '../../stores/schedules'
import type { Device, DevicePatch } from '../../types/device'
import { evaluate, momentOf, toMinutes, type Rule } from './engine'

export interface RunnerState {
  /** Rules that were already true on the last tick, so they do not fire again. */
  active: Map<string, Rule>
  /** Schedules already run, as "id date time". */
  done: Set<string>
}

export const newRunnerState = (): RunnerState => ({ active: new Map(), done: new Set() })

export interface Run {
  source: string // rule name, or "Schedule"
  commands: { deviceId: string; patch: DevicePatch }[]
}

function wouldChange(device: Device | undefined, patch: DevicePatch): boolean {
  if (!device?.online) return false
  return Object.entries(patch).some(([key, value]) => device[key as keyof Device] !== value)
}

/**
 * Decides what should run now. A rule fires when it changes from false to true, not on every tick,
 * so a user can still override a device afterwards. Sends nothing itself.
 */
export function tick(
  state: RunnerState,
  rules: Rule[],
  schedules: Schedule[],
  devices: Device[],
  date: Date,
): { runs: Run[]; state: RunnerState } {
  const moment = momentOf(date)
  const find = (id: string) => devices.find((d) => d.id === id)
  const active = new Map<string, Rule>()
  const done = new Set(state.done)
  const runs: Run[] = []

  for (const rule of rules) {
    if (!rule.enabled || !evaluate(rule, devices, moment).fires) continue
    active.set(rule.id, rule)
    // Comparing the object, not just the id, means an edited rule counts as new.
    if (state.active.get(rule.id) === rule) continue
    const commands = rule.actions.filter((a) => wouldChange(find(a.deviceId), a.patch))
    if (commands.length > 0) runs.push({ source: rule.name, commands })
  }

  for (const schedule of schedules) {
    if (!schedule.days.includes(moment.day) || toMinutes(schedule.time) !== moment.minutes) continue
    const key = `${schedule.id} ${date.toDateString()} ${schedule.time}`
    if (done.has(key)) continue
    done.add(key)
    if (wouldChange(find(schedule.deviceId), schedule.patch)) {
      runs.push({ source: 'Schedule', commands: [{ deviceId: schedule.deviceId, patch: schedule.patch }] })
    }
  }

  return { runs, state: { active, done } }
}
