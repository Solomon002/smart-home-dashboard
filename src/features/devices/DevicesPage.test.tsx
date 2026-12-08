import { act, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { initialDevices } from '../../data/devices'
import { useDevices } from '../../stores/devices'
import { DevicesPage } from './DevicesPage'

describe('DevicesPage', () => {
  beforeEach(() => useDevices.setState({ devices: initialDevices, pending: [] }))

  it('groups devices by room', () => {
    render(<DevicesPage />)
    const entrance = screen.getByRole('region', { name: 'Entrance' })
    expect(within(entrance).getByRole('listitem', { name: 'Front door lock' })).toBeInTheDocument()
    expect(within(entrance).queryByRole('listitem', { name: 'Bedside lamp' })).not.toBeInTheDocument()
  })

  it('updates a card when its device goes offline', () => {
    render(<DevicesPage />)
    const card = screen.getByRole('listitem', { name: 'Front door lock' })
    expect(card).toHaveTextContent('Locked')

    act(() => useDevices.getState().receive({ kind: 'connectivity', online: false, deviceId: 'lock-front', timestamp: 1 }))

    expect(card).toHaveTextContent('Offline')
    expect(card).not.toHaveTextContent('Locked')
  })
})
