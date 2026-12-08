import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { DevicePatch } from '../types/device'

export interface Schedule {
  id: string
  deviceId: string
  time: string // HH:MM, 24-hour
  days: number[] // 0 = Monday
  label: string
  patch: DevicePatch
}

interface SchedulesState {
  schedules: Schedule[]
  add: (schedule: Omit<Schedule, 'id'>) => void
  remove: (id: string) => void
}

export const useSchedules = create<SchedulesState>()(
  persist(
    (set) => ({
      schedules: [],
      add: (schedule) =>
        set(({ schedules }) => ({ schedules: [...schedules, { ...schedule, id: crypto.randomUUID() }] })),
      remove: (id) => set(({ schedules }) => ({ schedules: schedules.filter((s) => s.id !== id) })),
    }),
    { name: 'schedules' },
  ),
)
