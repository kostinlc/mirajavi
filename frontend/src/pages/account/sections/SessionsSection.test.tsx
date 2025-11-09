import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import { SessionsSection } from './SessionsSection'

const revokeMock = vi.fn().mockResolvedValue({ ok: true })

vi.mock('../../../features/account/hooks', () => ({
  useSessions: () => ({
    data: [
      { id: 'cur', device: 'MacBook', ip: '192.168.0.2', last_seen: new Date().toISOString(), current: true },
      { id: 'other', device: 'iPhone', ip: '10.0.0.5', last_seen: new Date().toISOString(), current: false },
    ],
    isLoading: false,
  }),
  useRevokeOtherSessions: () => ({ mutateAsync: revokeMock, isPending: false }),
}))

vi.mock('../../../components/ui/use-toast', () => ({
  useToast: () => ({ toast: vi.fn(), toasts: [], dismiss: vi.fn() }),
}))

describe('SessionsSection', () => {
  it('renders list and revokes other sessions', async () => {
    render(<SessionsSection />)
    expect(screen.getByText(/MacBook/)).toBeInTheDocument()
    expect(screen.getByText(/iPhone/)).toBeInTheDocument()
    // Click revoke
    const btn = screen.getByText('Cerrar otras sesiones')
    fireEvent.click(btn)
    // Confirm dialog appears
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    const confirmBtn = screen.getByLabelText('Confirmar')
    fireEvent.click(confirmBtn)
    await waitFor(() => {
      expect(revokeMock).toHaveBeenCalled()
    })
  })
})