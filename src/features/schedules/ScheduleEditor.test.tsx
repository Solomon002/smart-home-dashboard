import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { initialDevices } from '../../data/devices'
import { useSchedules } from '../../stores/schedules'
import { ScheduleEditor } from './ScheduleEditor'

const lock = initialDevices.find((d) => d.type === 'lock')!

describe('ScheduleEditor', () => {
  beforeEach(() => useSchedules.setState({ schedules: [] }))

  it('adds and removes a schedule', () => {
    render(<ScheduleEditor device={lock} />)
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '22:30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add schedule' }))
    expect(screen.getByText(/22:30 Lock/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Remove 22:30 Lock' }))
    expect(screen.getByText('No schedules yet.')).toBeInTheDocument()
  })
})
