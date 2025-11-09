import { render, screen, fireEvent } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'
import { NotificationsSection } from './NotificationsSection'

vi.mock('../../../features/settings/hooks', () => ({
  useNotificationsSettings: () => ({
    data: {
      email_enabled: true,
      in_app_enabled: true,
      digest_frequency: 'daily',
      signals_updates: true,
      crm_sync_status: true,
      ai_budget_threshold: true,
    },
    isLoading: false,
  }),
  useUpdateNotificationsSettings: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))

vi.mock('../../../components/ui/use-toast', () => ({
  useToast: () => ({ toast: vi.fn(), toasts: [], dismiss: vi.fn() }),
}))

// Minimal smoke test for rendering and submit disabling state
describe('NotificationsSection', () => {
  it('renders and allows toggling', () => {
    render(<NotificationsSection />)
    // Check labels exist
    expect(screen.getByLabelText('Email habilitado')).toBeInTheDocument()
    expect(screen.getByLabelText('In-app habilitado')).toBeInTheDocument()
    // Toggle checkbox
    const emailToggle = screen.getByLabelText('Email habilitado') as HTMLInputElement
    fireEvent.click(emailToggle)
    expect(emailToggle.checked).toBe(false)
  })
})