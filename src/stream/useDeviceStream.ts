import { useEffect } from 'react'
import { useDevices } from '../stores/devices'
import { useEnergy } from '../stores/energy'
import { startMockStream } from './mockStream'

/** Feeds the mock stream into the stores while the calling component is mounted. */
export function useDeviceStream() {
  useEffect(
    () =>
      startMockStream({
        getDevices: () => useDevices.getState().devices,
        onEvent: (event) => useDevices.getState().receive(event),
      }),
    [],
  )

  // Once a second, record how much power the whole home is drawing.
  useEffect(() => {
    const record = () => {
      const watts = useDevices.getState().devices.reduce((sum, d) => sum + (d.online ? d.powerW : 0), 0)
      useEnergy.getState().sample({ t: Date.now(), watts: Math.round(watts * 10) / 10 })
    }
    record()
    const timer = setInterval(record, 1000)
    return () => clearInterval(timer)
  }, [])
}
