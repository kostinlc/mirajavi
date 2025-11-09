import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import { IntegrationsSection } from './IntegrationsSection'

vi.mock('../../../features/settings/hooks', () => ({
  useGoogleStatus: () => ({ data: { connected: true, account_email: 'test@example.com', scopes: ['gmail.read'] }, isLoading: false }),
  useDisconnectGoogle: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateCrmSettings: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))

vi.mock('../../../components/ui/use-toast', () => ({
  useToast: () => ({ toast: vi.fn(), toasts: [], dismiss: vi.fn() }),
}))

describe('IntegrationsSection', () => {
  it('shows disconnect dialog when clicking Desconectar', () => {
    render(<IntegrationsSection />)
    const btn = screen.getByText('Desconectar')
    fireEvent.click(btn)
    expect(screen.getByText('Desconectar Google')).toBeInTheDocument()
  })
})