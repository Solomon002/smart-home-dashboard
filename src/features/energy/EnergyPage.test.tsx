import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EnergyPage } from './EnergyPage'

describe('EnergyPage', () => {
  it('lists the surges in the last 30 days', () => {
    render(<EnergyPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Last 30 days' }))
    expect(screen.getByRole('list', { name: 'Unusual surges' }).children.length).toBeGreaterThan(0)
  })

  it('asks for a valid range when the dates are the wrong way round', () => {
    render(<EnergyPage />)
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2999-01-01' } })
    expect(screen.getByRole('alert')).toHaveTextContent(/start date/i)
  })

  it('marks the chosen preset', () => {
    render(<EnergyPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Last 24 hours' }))
    expect(screen.getByRole('button', { name: 'Last 24 hours' })).toHaveAttribute('aria-pressed', 'true')
  })
})
