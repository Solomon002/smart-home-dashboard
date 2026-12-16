import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { App } from './App'

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App shell', () => {
  it('shows the page for the current route', () => {
    renderAt('/automations')
    expect(screen.getByRole('heading', { name: 'Automations' })).toBeInTheDocument()
  })

  it('loads the Energy page on demand', async () => {
    renderAt('/energy')
    // The first load compiles the chart library, which is slow in the test environment.
    expect(await screen.findByRole('heading', { name: 'Energy' }, { timeout: 15000 })).toBeInTheDocument()
  }, 20000)

  it('toggles and remembers the theme', () => {
    renderAt('/')
    const before = document.documentElement.dataset.theme
    fireEvent.click(screen.getByRole('button', { name: /switch to/i }))
    const after = document.documentElement.dataset.theme
    expect(after).not.toBe(before)
    expect(localStorage.getItem('theme')).toBe(after)
  })
})
