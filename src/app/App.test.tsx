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
    renderAt('/energy')
    expect(screen.getByRole('heading', { name: 'Energy' })).toBeInTheDocument()
  })

  it('toggles and remembers the theme', () => {
    renderAt('/')
    const before = document.documentElement.dataset.theme
    fireEvent.click(screen.getByRole('button', { name: /switch to/i }))
    const after = document.documentElement.dataset.theme
    expect(after).not.toBe(before)
    expect(localStorage.getItem('theme')).toBe(after)
  })
})
