export type Room = 'living-room' | 'kitchen' | 'bedroom' | 'entrance'

interface BaseDevice {
  id: string
  name: string
  room: Room
  online: boolean
  powerW: number // current draw in watts
}

export interface Light extends BaseDevice {
  type: 'light'
  on: boolean
  brightness: number // 0-100
  color: string // hex
}

export interface Thermostat extends BaseDevice {
  type: 'thermostat'
  currentTemp: number // Celsius
  targetTemp: number // Celsius
}

export interface Lock extends BaseDevice {
  type: 'lock'
  locked: boolean
}

export interface Camera extends BaseDevice {
  type: 'camera'
  recording: boolean
}

export type Device = Light | Thermostat | Lock | Camera

/** The settings a user can change. */
export type DevicePatch = Partial<
  Pick<Light, 'on' | 'brightness' | 'color'> &
    Pick<Thermostat, 'targetTemp'> &
    Pick<Lock, 'locked'> &
    Pick<Camera, 'recording'>
>
