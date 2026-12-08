import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSimulation } from '../api/mockApi'
import { initialDevices } from '../data/devices'
import { useDevices, withPending } from './devices'
import { useNotifications } from './notifications'

const view = (id: string) => {
  const { devices, pending } = useDevices.getState()
  return withPending(devices, pending).find((d) => d.id === id)!
}

describe('sendCommand', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useDevices.setState({ devices: initialDevices, pending: [] })
    useNotifications.setState({ items: [] })
    useSimulation.setState({ failureRate: 0, delayMs: 100 })
  })
  afterEach(() => vi.useRealTimers())

  it('shows the change at once and keeps it on success', async () => {
    const done = useDevices.getState().sendCommand('lock-front', { locked: false })
    expect(view('lock-front')).toMatchObject({ locked: false })

    await vi.advanceTimersByTimeAsync(100)
    await done
    expect(view('lock-front')).toMatchObject({ locked: false })
    expect(useDevices.getState().pending).toHaveLength(0)
  })

  it('rolls back and notifies on failure', async () => {
    useSimulation.setState({ failureRate: 1 })
    const done = useDevices.getState().sendCommand('lock-front', { locked: false })

    await vi.advanceTimersByTimeAsync(100)
    await done
    expect(view('lock-front')).toMatchObject({ locked: true })
    expect(useNotifications.getState().items[0]).toMatchObject({ level: 'error' })
  })

  it('keeps a newer change when an older one fails', async () => {
    useSimulation.setState({ failureRate: 1 })
    const first = useDevices.getState().sendCommand('light-living', { brightness: 20 })
    useSimulation.setState({ failureRate: 0, delayMs: 200 })
    const second = useDevices.getState().sendCommand('light-living', { brightness: 50 })

    await vi.advanceTimersByTimeAsync(200)
    await Promise.all([first, second])
    expect(view('light-living')).toMatchObject({ brightness: 50 })
  })
})
