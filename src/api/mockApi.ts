import { create } from 'zustand'

export const NORMAL_FAILURE_RATE = 0.1

interface SimulationState {
  failureRate: number // 0-1
  delayMs: number
}

export const useSimulation = create<SimulationState>()(() => ({
  failureRate: NORMAL_FAILURE_RATE,
  delayMs: 600,
}))

/** Pretends to send a command to a device: waits, then sometimes fails. */
export function sendToDevice(): Promise<void> {
  const { delayMs, failureRate } = useSimulation.getState()
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < failureRate) reject(new Error('The device did not respond'))
      else resolve()
    }, delayMs)
  })
}
