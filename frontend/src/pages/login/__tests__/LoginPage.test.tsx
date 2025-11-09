import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LoginPage } from '../LoginPage'
import { QueryProvider } from '../../../providers/QueryProvider'
import { ToastProvider } from '../../../components/ui/use-toast'

describe('LoginPage (smoke)', () => {
  it('renders header and tabs', () => {
    render(
      <QueryProvider>
        <ToastProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </ToastProvider>
      </QueryProvider>
    )
    expect(screen.getByRole('heading', { name: /login/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Google' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Email' })).toBeInTheDocument()
  })
})