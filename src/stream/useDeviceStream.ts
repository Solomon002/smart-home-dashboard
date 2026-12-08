import { useEffect } from 'react'
import { useDevices } from '../stores/devices'
import { startMockStream } from './mockStream'

/** Feeds the mock stream into the device store while the calling component is mounted. */
export function useDeviceStream() {
  useEffect(
    () =>
      startMockStream({
        getDevices: () => useDevices.getState().devices,
        onEvent: (event) => useDevices.getState().receive(event),
      }),
    [],
  )
}
