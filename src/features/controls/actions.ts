import type { Device, DevicePatch } from '../../types/device'

export interface Action {
  label: string
  patch: DevicePatch
}

/** The on/off style actions each device type offers. Thermostats take a temperature instead. */
export const actions: Record<Exclude<Device['type'], 'thermostat'>, Action[]> = {
  light: [
    { label: 'Turn on', patch: { on: true } },
    { label: 'Turn off', patch: { on: false } },
  ],
  lock: [
    { label: 'Lock', patch: { locked: true } },
    { label: 'Unlock', patch: { locked: false } },
  ],
  camera: [
    { label: 'Start recording', patch: { recording: true } },
    { label: 'Stop recording', patch: { recording: false } },
  ],
}
