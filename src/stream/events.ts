import type { Device } from '../types/device'

export type DeviceEvent = { deviceId: string; timestamp: number } & (
  | { kind: 'connectivity'; online: boolean }
  | { kind: 'temperature'; value: number }
  | { kind: 'power'; watts: number }
)

/** Returns the device as it is after the event. Never mutates the input. */
export function applyEvent(device: Device, event: DeviceEvent): Device {
  if (device.id !== event.deviceId) return device

  switch (event.kind) {
    case 'connectivity':
      return { ...device, online: event.online, powerW: event.online ? device.powerW : 0 }
    case 'temperature':
      return device.type === 'thermostat' ? { ...device, currentTemp: event.value } : device
    case 'power':
      return { ...device, powerW: event.watts }
  }
}
