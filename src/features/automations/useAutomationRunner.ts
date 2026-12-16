import { useEffect } from 'react'
import { useDevices, withPending } from '../../stores/devices'
import { useNotifications } from '../../stores/notifications'
import { useRules } from '../../stores/rules'
import { useSchedules } from '../../stores/schedules'
import { deviceLabel } from './engine'
import { newRunnerState, tick } from './runner'

/** Once a second, runs any rule or schedule that is due. Only works while the app is open. */
export function useAutomationRunner() {
  useEffect(() => {
    let state = newRunnerState()

    const timer = setInterval(() => {
      const { devices, pending, sendCommand } = useDevices.getState()
      // Include unconfirmed commands, so the same one is not sent twice.
      const view = withPending(devices, pending)
      const result = tick(state, useRules.getState().rules, useSchedules.getState().schedules, view, new Date())
      state = result.state

      for (const { source, commands } of result.runs) {
        const names = commands.map((c) => deviceLabel(view.find((d) => d.id === c.deviceId))).join(', ')
        useNotifications.getState().notify('info', `${source} is changing ${names}`)
        for (const { deviceId, patch } of commands) void sendCommand(deviceId, patch)
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [])
}
