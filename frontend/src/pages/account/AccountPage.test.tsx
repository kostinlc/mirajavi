import React from 'react'
import { render, screen } from '@testing-library/react'
import { vi } from 'vitest'
const mockUseMe = vi.fn()
vi.mock('../../features/auth/hooks', () => ({
  useMe: mockUseMe,
}))
import { AccountPage } from './AccountPage'

describe('AccountPage (loading)', () => {
  it('shows loading state for user', () => {
    mockUseMe.mockReturnValue({ data: undefined, isLoading: true })
    render(<AccountPage />)
    expect(screen.getByText('Cargando usuario…')).toBeInTheDocument()
  })
})

describe('AccountPage (success)', () => {
  it('renders user name and email', () => {
    mockUseMe.mockReturnValue({ data: { full_name: 'Jane Doe', email: 'jane@example.com' }, isLoading: false })
    render(<AccountPage />)
    expect(screen.getByText(/Jane Doe/)).toBeInTheDocument()
    expect(screen.getByText(/jane@example.com/)).toBeInTheDocument()
    // Tabs exist
    expect(screen.getByText('Cuenta / Perfil')).toBeInTheDocument()
  })
})