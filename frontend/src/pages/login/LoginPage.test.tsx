import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LoginPage } from './LoginPage'
import { QueryProvider } from '../../providers/QueryProvider'
import { ToastProvider } from '../../components/ui/use-toast'

test('renders LoginPage heading', () => {
  render(
    <QueryProvider>
      <ToastProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </ToastProvider>
    </QueryProvider>
  )
  expect(screen.getByRole('heading', { name: /Login/i })).toBeInTheDocument()
  expect(screen.getByRole('tab', { name: 'Google' })).toBeInTheDocument()
  expect(screen.getByRole('tab', { name: 'Email' })).toBeInTheDocument()
})
