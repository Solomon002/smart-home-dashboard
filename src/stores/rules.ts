import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Rule } from '../features/automations/engine'

interface RulesState {
  rules: Rule[]
  save: (rule: Omit<Rule, 'id'>, id?: string) => void
  remove: (id: string) => void
  setEnabled: (id: string, enabled: boolean) => void
}

export const useRules = create<RulesState>()(
  persist(
    (set) => ({
      rules: [],
      save: (rule, id) =>
        set(({ rules }) => ({
          rules: id
            ? rules.map((r) => (r.id === id ? { ...rule, id } : r))
            : [...rules, { ...rule, id: crypto.randomUUID() }],
        })),
      setEnabled: (id, enabled) =>
        set(({ rules }) => ({ rules: rules.map((r) => (r.id === id ? { ...r, enabled } : r)) })),
      remove: (id) => set(({ rules }) => ({ rules: rules.filter((r) => r.id !== id) })),
    }),
    { name: 'rules' },
  ),
)
