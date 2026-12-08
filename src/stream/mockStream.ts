import type { Device } from '../types/device'
import type { DeviceEvent } from './events'

const round = (value: number) => Math.round(value * 10) / 10

/** Typical draw for a device in its current state. */
function baseWatts(device: Device): number {
  switch (device.type) {
    case 'light':
      return device.on ? (device.brightness / 100) * 12 : 0
    case 'thermostat':
      return device.currentTemp < device.targetTemp ? 120 : 15
    case 'lock':
      return 1
    case 'camera':
      return device.recording ? 4 : 2
  }
}

/** Makes one believable event. `random` is injectable so tests are repeatable. */
export function nextEvent(devices: Device[], random: () => number, timestamp: number): DeviceEvent {
  const device = devices[Math.floor(random() * devices.length)]
  const base = { deviceId: device.id, timestamp }

  // An offline device can only come back online.
  if (!device.online) return { ...base, kind: 'connectivity', online: random() < 0.3 }

  const roll = random()
  if (roll < 0.03) return { ...base, kind: 'connectivity', online: false }

  if (device.type === 'thermostat' && roll < 0.6) {
    // Drift towards the target, with a little noise.
    const drift = Math.sign(device.targetTemp - device.currentTemp) * 0.1
    return { ...base, kind: 'temperature', value: round(device.currentTemp + drift + (random() - 0.5) * 0.2) }
  }

  return { ...base, kind: 'power', watts: round(baseWatts(device) * (0.9 + random() * 0.2)) }
}

interface MockStreamOptions {
  getDevices: () => Device[]
  onEvent: (event: DeviceEvent) => void
  intervalMs?: number
  random?: () => number
}

/** Starts emitting events and returns a function that stops the stream. */
export function startMockStream({
  getDevices,
  onEvent,
  intervalMs = 1000,
  random = Math.random,
}: MockStreamOptions): () => void {
  const timer = setInterval(() => onEvent(nextEvent(getDevices(), random, Date.now())), intervalMs)
  return () => clearInterval(timer)
}
