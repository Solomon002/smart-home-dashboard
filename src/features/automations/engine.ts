import { roomLabel } from '../../data/devices'
import type { Device, DevicePatch } from '../../types/device'

export interface NumericCondition {
  deviceId: string
  type: 'temperature' | 'power'
  op: 'above' | 'below'
  value: number
}

export interface FlagCondition {
  deviceId: string
  type: 'online' | 'state'
  value: boolean
}

export type Condition = NumericCondition | FlagCondition

export function isNumeric(condition: Condition): condition is NumericCondition {
  return condition.type === 'temperature' || condition.type === 'power'
}

export type ConditionType = Condition['type']

export interface TimeWindow {
  from: string // HH:MM, 24-hour
  to: string // earlier than `from` means the window runs past midnight
  days: number[] // 0 = Monday, the day the window starts
}

export interface RuleAction {
  deviceId: string
  patch: DevicePatch
}

export interface Rule {
  id: string
  name: string
  enabled?: boolean // runs on its own when true
  match: 'all' | 'any'
  conditions: Condition[]
  window: TimeWindow | null
  actions: RuleAction[]
}

export interface Moment {
  day: number // 0 = Monday
  minutes: number // since midnight
}

export interface RuleResult {
  rule: Rule
  windowOpen: boolean
  conditions: { text: string; passed: boolean; note?: string }[]
  fires: boolean
  actions: { text: string; outcome: 'would change' | 'already set' | 'device offline' }[]
}

export const emptyDraft: Omit<Rule, 'id'> = { name: '', enabled: true, match: 'all', conditions: [], window: null, actions: [] }

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function momentOf(date: Date): Moment {
  return { day: (date.getDay() + 6) % 7, minutes: date.getHours() * 60 + date.getMinutes() }
}

export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function inWindow(window: TimeWindow, { day, minutes }: Moment): boolean {
  const from = toMinutes(window.from)
  const to = toMinutes(window.to)
  const today = window.days.includes(day)

  if (from === to) return today // the whole day
  if (from < to) return today && minutes >= from && minutes < to

  // Overnight: the early-morning part belongs to the window that started yesterday.
  const yesterday = window.days.includes((day + 6) % 7)
  return (today && minutes >= from) || (yesterday && minutes < to)
}

/** What a device's on/off state is called, e.g. a lock is "locked". */
export function stateWord(type: Device['type'] | undefined): string {
  if (type === 'lock') return 'locked'
  if (type === 'camera') return 'recording'
  return 'on'
}

export function stateOf(device: Device): boolean {
  if (device.type === 'light') return device.on
  if (device.type === 'lock') return device.locked
  if (device.type === 'camera') return device.recording
  return false
}

export function conditionTypes(device: Device): ConditionType[] {
  return device.type === 'thermostat' ? ['temperature', 'power', 'online'] : ['state', 'power', 'online']
}

export function deviceLabel(device: Device | undefined): string {
  if (!device) return 'Missing device'
  return `${device.name} (${roomLabel(device.room)})`
}

export function describeCondition(condition: Condition, device: Device | undefined): string {
  const name = deviceLabel(device)
  switch (condition.type) {
    case 'temperature':
      return `${name} temperature is ${condition.op} ${condition.value} °C`
    case 'power':
      return `${name} power is ${condition.op} ${condition.value} W`
    case 'online':
      return `${name} is ${condition.value ? 'online' : 'offline'}`
    case 'state':
      return `${name} is ${condition.value ? '' : 'not '}${stateWord(device?.type)}`
  }
}

export function describeAction({ patch }: RuleAction, device: Device | undefined): string {
  const name = deviceLabel(device)
  if (patch.targetTemp !== undefined) return `Set ${name} to ${patch.targetTemp} °C`
  if (patch.on !== undefined) return `Turn ${patch.on ? 'on' : 'off'} ${name}`
  if (patch.locked !== undefined) return `${patch.locked ? 'Lock' : 'Unlock'} ${name}`
  if (patch.recording !== undefined) return `${patch.recording ? 'Start' : 'Stop'} recording on ${name}`
  return `Change ${name}`
}

function checkCondition(condition: Condition, device: Device | undefined): { passed: boolean; note?: string } {
  if (!device) return { passed: false, note: 'device not found' }
  if (!isNumeric(condition) && condition.type === 'online') return { passed: device.online === condition.value }
  // An offline device has no trustworthy readings, so nothing about it can be true.
  if (!device.online) return { passed: false, note: 'device offline' }

  if (!isNumeric(condition)) {
    const now = stateOf(device)
    return { passed: now === condition.value, note: `now ${now ? '' : 'not '}${stateWord(device.type)}` }
  }

  const reading =
    condition.type === 'power' ? device.powerW : device.type === 'thermostat' ? device.currentTemp : undefined
  if (reading === undefined) return { passed: false, note: 'no reading' }
  return {
    passed: condition.op === 'above' ? reading > condition.value : reading < condition.value,
    note: `now ${Math.round(reading * 10) / 10} ${condition.type === 'power' ? 'W' : '°C'}`,
  }
}

/** Works out what a rule would do at a given moment. Sends nothing to any device. */
export function evaluate(rule: Rule, devices: Device[], moment: Moment): RuleResult {
  const find = (id: string) => devices.find((d) => d.id === id)

  const conditions = rule.conditions.map((c) => ({
    text: describeCondition(c, find(c.deviceId)),
    ...checkCondition(c, find(c.deviceId)),
  }))
  const windowOpen = rule.window ? inWindow(rule.window, moment) : true
  const conditionsMet =
    conditions.length === 0 ||
    (rule.match === 'all' ? conditions.every((c) => c.passed) : conditions.some((c) => c.passed))

  const actions = rule.actions.map((action) => {
    const device = find(action.deviceId)
    const alreadySet =
      device && Object.entries(action.patch).every(([key, value]) => device[key as keyof Device] === value)
    const outcome: RuleResult['actions'][number]['outcome'] = !device?.online
      ? 'device offline'
      : alreadySet
        ? 'already set'
        : 'would change'
    return { text: describeAction(action, device), outcome }
  })

  return { rule, windowOpen, conditions, fires: windowOpen && conditionsMet, actions }
}

/** Warns when two rules that fire together want different values for the same setting. */
export function findConflicts(results: RuleResult[], devices: Device[]): string[] {
  const wanted = new Map<string, { value: unknown; rule: string }>()
  const conflicts: string[] = []

  for (const { rule, fires } of results) {
    if (!fires) continue
    for (const { deviceId, patch } of rule.actions) {
      for (const [setting, value] of Object.entries(patch)) {
        const key = `${deviceId}:${setting}`
        const first = wanted.get(key)
        if (first && first.value !== value) {
          const device = devices.find((d) => d.id === deviceId)
          conflicts.push(`"${first.rule}" and "${rule.name}" disagree about ${deviceLabel(device)}.`)
        } else {
          wanted.set(key, { value, rule: rule.name })
        }
      }
    }
  }
  return [...new Set(conflicts)]
}

/** Returns why a rule cannot be saved, or null if it is complete. */
export function validateRule(rule: Omit<Rule, 'id'>): string | null {
  if (!rule.name.trim()) return 'Give the rule a name.'
  if (rule.conditions.length === 0 && !rule.window) return 'Add a condition or a time window.'
  if (rule.conditions.some((c) => isNumeric(c) && !Number.isFinite(c.value)))
    return 'Enter a number for every temperature or power condition.'
  if (rule.window && (!rule.window.from || !rule.window.to)) return 'Set both times for the window.'
  if (rule.window && rule.window.days.length === 0) return 'Pick at least one day for the window.'
  if (rule.actions.length === 0) return 'Add at least one action.'
  if (rule.actions.some((a) => a.patch.targetTemp !== undefined && !Number.isFinite(a.patch.targetTemp)))
    return 'Enter a target temperature.'
  return null
}
