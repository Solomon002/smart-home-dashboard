import type { Device, Room } from '../types/device'

export const rooms: { id: Room; label: string }[] = [
  { id: 'living-room', label: 'Living room' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'bedroom', label: 'Bedroom' },
  { id: 'entrance', label: 'Entrance' },
]

export const initialDevices: Device[] = [
  { id: 'light-living', type: 'light', name: 'Ceiling light', room: 'living-room', online: true, powerW: 9, on: true, brightness: 80, color: '#ffd9a0' },
  { id: 'thermo-living', type: 'thermostat', name: 'Thermostat', room: 'living-room', online: true, powerW: 120, currentTemp: 21.5, targetTemp: 22 },
  { id: 'cam-living', type: 'camera', name: 'Indoor camera', room: 'living-room', online: false, powerW: 0, recording: false },
  { id: 'light-kitchen', type: 'light', name: 'Counter strip', room: 'kitchen', online: true, powerW: 0, on: false, brightness: 60, color: '#ffffff' },
  { id: 'light-bedroom', type: 'light', name: 'Bedside lamp', room: 'bedroom', online: true, powerW: 6, on: true, brightness: 35, color: '#ffb36b' },
  { id: 'thermo-bedroom', type: 'thermostat', name: 'Thermostat', room: 'bedroom', online: true, powerW: 90, currentTemp: 19, targetTemp: 20 },
  { id: 'lock-front', type: 'lock', name: 'Front door lock', room: 'entrance', online: true, powerW: 1, locked: true },
  { id: 'cam-door', type: 'camera', name: 'Doorbell camera', room: 'entrance', online: true, powerW: 4, recording: true },
]

export function roomLabel(id: string): string {
  return rooms.find((r) => r.id === id)?.label ?? id
}
