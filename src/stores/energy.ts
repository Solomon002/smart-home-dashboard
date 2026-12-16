import { create } from 'zustand'

export interface Sample {
  t: number
  watts: number
}

export const LIVE_WINDOW = 120 // samples kept, one per second

interface EnergyState {
  live: Sample[]
  sample: (sample: Sample) => void
}

export const useEnergy = create<EnergyState>()((set) => ({
  live: [],
  sample: (sample) => set(({ live }) => ({ live: [...live.slice(1 - LIVE_WINDOW), sample] })),
}))
