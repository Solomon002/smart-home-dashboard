import { useMemo } from 'react'
import { create } from 'zustand'
import { sendToDevice } from '../api/mockApi'
import { initialDevices, roomLabel } from '../data/devices'
import { applyEvent, type DeviceEvent } from '../stream/events'
import type { Device, DevicePatch } from '../types/device'
import { useEventLog, type NewLogEntry } from './eventLog'
import { useNotifications } from './notifications'

export interface PendingCommand {
  id: number
  deviceId: string
  patch: DevicePatch
}

let nextCommandId = 1

type LogBody = Pick<NewLogEntry, 'kind' | 'level' | 'message'>

function logFor(device: Device, t: number, body: LogBody) {
  useEventLog.getState().append({ t, deviceId: device.id, deviceName: device.name, room: device.room, ...body })
}

function describeEvent(event: DeviceEvent): LogBody {
  switch (event.kind) {
    case 'connectivity':
      return {
        kind: 'connectivity',
        level: event.online ? 'info' : 'warn',
        message: event.online ? 'Back online' : 'Went offline',
      }
    case 'temperature':
      return { kind: 'telemetry', level: 'info', message: `Temperature ${event.value.toFixed(1)} °C` }
    case 'power':
      return { kind: 'telemetry', level: 'info', message: `Power draw ${event.watts.toFixed(1)} W` }
  }
}

function describePatch(patch: DevicePatch): string {
  return Object.entries(patch)
    .map(([key, value]) => `${key} = ${String(value)}`)
    .join(', ')
}

/** What the user should see: confirmed state with unconfirmed commands layered on top. */
export function withPending(devices: Device[], pending: PendingCommand[]): Device[] {
  return devices.map((device) =>
    pending
      .filter((command) => command.deviceId === device.id)
      .reduce((result, { patch }) => ({ ...result, ...patch }) as Device, device),
  )
}

interface DevicesState {
  devices: Device[] // last confirmed state
  pending: PendingCommand[]
  receive: (event: DeviceEvent) => void
  sendCommand: (deviceId: string, patch: DevicePatch) => Promise<void>
}

export const useDevices = create<DevicesState>()((set, get) => ({
  devices: initialDevices,
  pending: [],

  receive: (event) => {
    const before = get().devices.find((d) => d.id === event.deviceId)
    set(({ devices }) => ({ devices: devices.map((d) => applyEvent(d, event)) }))

    if (before) {
      logFor(before, event.timestamp, describeEvent(event))
    }

    if (before && event.kind === 'connectivity' && before.online !== event.online) {
      useNotifications
        .getState()
        .notify('info', `${before.name} (${roomLabel(before.room)}) is ${event.online ? 'back online' : 'offline'}`)
    }
  },

  sendCommand: async (deviceId, patch) => {
    const command = { id: nextCommandId++, deviceId, patch }
    const others = () => get().pending.filter((c) => c.id !== command.id)
    set(({ pending }) => ({ pending: [...pending, command] }))

    try {
      await sendToDevice()
      if (!get().devices.find((d) => d.id === deviceId)?.online) throw new Error('The device is offline')
      set(({ devices }) => ({
        devices: devices.map((d) => (d.id === deviceId ? ({ ...d, ...patch } as Device) : d)),
        pending: others(),
      }))
      const device = get().devices.find((d) => d.id === deviceId)
      if (device) logFor(device, Date.now(), { kind: 'command', level: 'info', message: `Set ${describePatch(patch)}` })
    } catch (error) {
      // Rolling back is just dropping the pending patch; confirmed state was never changed.
      set({ pending: others() })
      const device = get().devices.find((d) => d.id === deviceId)
      const reason = error instanceof Error ? error.message : 'Unknown error'
      useNotifications.getState().notify('error', `${device?.name ?? 'Device'}: change undone. ${reason}.`)
      if (device) {
        logFor(device, Date.now(), {
          kind: 'command',
          level: 'error',
          message: `Set ${describePatch(patch)} failed and was undone: ${reason}`,
        })
      }
    }
  },
}))

export function useDeviceViews(): Device[] {
  const devices = useDevices((s) => s.devices)
  const pending = useDevices((s) => s.pending)
  return useMemo(() => withPending(devices, pending), [devices, pending])
}
