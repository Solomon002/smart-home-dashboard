import { useState } from 'react'
import { useDeviceViews } from '../../stores/devices'
import { useRules } from '../../stores/rules'
import { DryRun } from './DryRun'
import { describeAction, describeCondition, DAYS, emptyDraft, type Rule } from './engine'
import { RuleEditor } from './RuleEditor'
import { card } from './ui'

function summary(rule: Rule, devices: ReturnType<typeof useDeviceViews>): string {
  const find = (id: string) => devices.find((d) => d.id === id)
  const parts = [
    rule.conditions
      .map((c) => describeCondition(c, find(c.deviceId)))
      .join(rule.match === 'all' ? ' and ' : ' or '),
    rule.window && `between ${rule.window.from} and ${rule.window.to} (${rule.window.days.map((d) => DAYS[d]).join(', ')})`,
  ].filter(Boolean)
  const then = rule.actions.map((a) => describeAction(a, find(a.deviceId))).join('; ')
  return `If ${parts.join(', ')}, then ${then.charAt(0).toLowerCase()}${then.slice(1)}.`
}

export function AutomationsPage() {
  const devices = useDeviceViews()
  const rules = useRules((s) => s.rules)
  const save = useRules((s) => s.save)
  const remove = useRules((s) => s.remove)
  const setEnabled = useRules((s) => s.setEnabled)
  const [editingId, setEditingId] = useState<string>()
  const [formVersion, setFormVersion] = useState(0)
  const editing = rules.find((r) => r.id === editingId)

  const reset = (id?: string) => {
    setEditingId(id)
    setFormVersion((v) => v + 1) // remounts the form with fresh values
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Automations</h1>
      <p className="text-sm text-slate-500">
        Rules and device schedules run while this app is open. A rule acts when it becomes true.
      </p>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <div className="space-y-4">
          <RuleEditor
            key={formVersion}
            devices={devices}
            initial={editing ?? emptyDraft}
            editing={Boolean(editing)}
            onSave={({ name, match, conditions, window, actions }) => {
              // Read `enabled` from the saved rule: it can be toggled while the form is open.
              save({ name, match, conditions, window, actions, enabled: editing ? editing.enabled : true }, editing?.id)
              reset()
            }}
            onCancel={() => reset()}
          />
          <div className="space-y-2">
            <h2 className="text-lg font-medium">Saved rules</h2>
            {rules.length === 0 && <p className="text-sm text-slate-500">No rules yet.</p>}
            <ul className="space-y-2">
              {rules.map((rule) => (
                <li key={rule.id} className={`${card} text-sm`}>
                  <h3 className="font-medium">{rule.name}</h3>
                  <p className="text-slate-600 dark:text-slate-400">{summary(rule, devices)}</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={Boolean(rule.enabled)}
                        onChange={(e) => setEnabled(rule.id, e.target.checked)}
                      />
                      Run automatically<span className="sr-only"> {rule.name}</span>
                    </label>
                    <button type="button" className="underline" aria-label={`Edit ${rule.name}`} onClick={() => reset(rule.id)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="underline"
                      aria-label={`Delete ${rule.name}`}
                      onClick={() => {
                        remove(rule.id)
                        if (rule.id === editingId) reset()
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <DryRun rules={rules} devices={devices} />
      </div>
    </section>
  )
}
