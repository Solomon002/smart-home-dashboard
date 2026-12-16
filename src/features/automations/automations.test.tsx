import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { initialDevices } from '../../data/devices'
import { useRules } from '../../stores/rules'
import { AutomationsPage } from './AutomationsPage'
import { evaluate, findConflicts, inWindow, validateRule, type Rule } from './engine'
import { newRunnerState, tick } from './runner'

const night = { from: '22:00', to: '06:00', days: [0] } // starts Monday night

const rule = (patch: Partial<Rule> = {}): Rule => ({
  id: 'r1',
  name: 'Cool down',
  match: 'all',
  conditions: [{ type: 'temperature', deviceId: 'thermo-living', op: 'above', value: 21 }],
  window: null,
  actions: [{ deviceId: 'thermo-living', patch: { targetTemp: 20 } }],
  ...patch,
})

const noon = { day: 0, minutes: 12 * 60 }

describe('inWindow', () => {
  it('handles a window that runs past midnight', () => {
    expect(inWindow(night, { day: 0, minutes: 23 * 60 })).toBe(true)
    expect(inWindow(night, { day: 1, minutes: 5 * 60 })).toBe(true) // Tuesday morning
    expect(inWindow(night, { day: 0, minutes: 5 * 60 })).toBe(false) // belongs to Sunday night
    expect(inWindow(night, { day: 1, minutes: 23 * 60 })).toBe(false)
  })

  it('includes the start and excludes the end', () => {
    const window = { from: '09:00', to: '17:00', days: [0] }
    expect(inWindow(window, { day: 0, minutes: 9 * 60 })).toBe(true)
    expect(inWindow(window, { day: 0, minutes: 17 * 60 })).toBe(false)
  })
})

describe('evaluate', () => {
  it('needs every condition for "all" but only one for "any"', () => {
    const conditions: Rule['conditions'] = [
      { type: 'temperature', deviceId: 'thermo-living', op: 'above', value: 21 },
      { type: 'state', deviceId: 'lock-front', value: false },
    ]
    expect(evaluate(rule({ conditions }), initialDevices, noon).fires).toBe(false)
    expect(evaluate(rule({ conditions, match: 'any' }), initialDevices, noon).fires).toBe(true)
  })

  it('never trusts readings from an offline device', () => {
    const result = evaluate(
      rule({ conditions: [{ type: 'state', deviceId: 'cam-living', value: false }] }),
      initialDevices,
      noon,
    )
    expect(result.fires).toBe(false)
    expect(result.conditions[0].note).toBe('device offline')
  })

  it('says what each action would do', () => {
    const result = evaluate(
      rule({
        actions: [
          { deviceId: 'thermo-living', patch: { targetTemp: 20 } },
          { deviceId: 'lock-front', patch: { locked: true } },
          { deviceId: 'cam-living', patch: { recording: true } },
        ],
      }),
      initialDevices,
      noon,
    )
    expect(result.actions.map((a) => a.outcome)).toEqual(['would change', 'already set', 'device offline'])
  })

  it('does not fire outside its time window', () => {
    expect(evaluate(rule({ window: night }), initialDevices, noon).fires).toBe(false)
  })

  it('reports rules that disagree', () => {
    const rules = [rule(), rule({ id: 'r2', name: 'Warm up', actions: [{ deviceId: 'thermo-living', patch: { targetTemp: 25 } }] })]
    const results = rules.map((r) => evaluate(r, initialDevices, noon))
    expect(findConflicts(results, initialDevices)).toHaveLength(1)
  })
})

describe('validateRule', () => {
  it('rejects incomplete rules', () => {
    expect(validateRule(rule())).toBeNull()
    expect(validateRule(rule({ name: ' ' }))).toMatch(/name/)
    expect(validateRule(rule({ conditions: [] }))).toMatch(/condition/)
    expect(validateRule(rule({ actions: [] }))).toMatch(/action/)
  })
})

describe('tick', () => {
  const lights = (patch: Partial<Rule> = {}) =>
    rule({ enabled: true, actions: [{ deviceId: 'thermo-living', patch: { targetTemp: 20 } }], ...patch })
  const monday = new Date(2026, 11, 7, 12, 0) // 7 December 2026

  it('fires once when a rule becomes true, then stays quiet', () => {
    const rules = [lights()]
    const first = tick(newRunnerState(), rules, [], initialDevices, monday)
    expect(first.runs).toHaveLength(1)
    expect(tick(first.state, rules, [], initialDevices, monday).runs).toHaveLength(0)
  })

  it('fires again after the rule has been false', () => {
    const rules = [lights()]
    const cold = initialDevices.map((d) => (d.type === 'thermostat' ? { ...d, currentTemp: 15 } : d))
    let state = tick(newRunnerState(), rules, [], initialDevices, monday).state
    state = tick(state, rules, [], cold, monday).state
    expect(tick(state, rules, [], initialDevices, monday).runs).toHaveLength(1)
  })

  it('ignores rules that are switched off and settings already in place', () => {
    expect(tick(newRunnerState(), [lights({ enabled: false })], [], initialDevices, monday).runs).toHaveLength(0)
    const same = lights({ actions: [{ deviceId: 'thermo-living', patch: { targetTemp: 22 } }] })
    expect(tick(newRunnerState(), [same], [], initialDevices, monday).runs).toHaveLength(0)
  })

  it('runs a schedule once, only on its day and minute', () => {
    const schedule = { id: 's1', deviceId: 'light-living', time: '12:00', days: [0], label: 'Off', patch: { on: false } }
    const first = tick(newRunnerState(), [], [schedule], initialDevices, monday)
    expect(first.runs).toHaveLength(1)
    expect(tick(first.state, [], [schedule], initialDevices, monday).runs).toHaveLength(0)
    expect(tick(newRunnerState(), [], [schedule], initialDevices, new Date(2026, 11, 8, 12, 0)).runs).toHaveLength(0)
    expect(tick(newRunnerState(), [], [schedule], initialDevices, new Date(2026, 11, 7, 12, 1)).runs).toHaveLength(0)
  })
})

describe('AutomationsPage', () => {
  afterEach(() => useRules.setState({ rules: [] }))

  it('builds a rule and dry-runs it with what-if readings', () => {
    render(<AutomationsPage />)

    fireEvent.click(screen.getByRole('button', { name: 'Save rule' }))
    expect(screen.getByRole('alert')).toHaveTextContent('name')

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Evening light' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add condition' }))
    fireEvent.change(screen.getByLabelText('Condition 1 device'), { target: { value: 'thermo-living' } })
    fireEvent.change(screen.getByLabelText('Condition 1 value'), { target: { value: '30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add action' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save rule' }))

    expect(useRules.getState().rules).toHaveLength(1)
    expect(screen.getByText('0 of 1 rule would fire.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Thermostat (Living room) temperature (°C)'), { target: { value: '31' } })
    expect(screen.getByText('1 of 1 rule would fire.')).toBeInTheDocument()
  })

  it('edits and deletes a saved rule', () => {
    useRules.setState({ rules: [rule()] })
    render(<AutomationsPage />)

    fireEvent.click(screen.getByRole('button', { name: 'Edit Cool down' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Cooler' } })
    fireEvent.click(screen.getByRole('button', { name: 'Update rule' }))
    expect(useRules.getState().rules.map((r) => r.name)).toEqual(['Cooler'])

    fireEvent.click(screen.getByRole('button', { name: 'Delete Cooler' }))
    expect(useRules.getState().rules).toEqual([])
  })
})
