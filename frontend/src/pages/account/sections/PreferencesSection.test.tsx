import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import { PreferencesSection } from './PreferencesSection'
import { LanguageProvider } from '../../../providers/LanguageProvider'

const mutateMock = vi.fn().mockResolvedValue({ ok: true })

vi.mock('../../../features/account/hooks', () => ({
  useMyPreferences: () => ({
    data: {
      theme: 'auto',
      language: 'es-CL',
      time_format: '24h',
      notifications_in_app: true,
      digest_frequency: 'daily',
    },
    isLoading: false,
  }),
  useUpdateMyPreferences: () => ({ mutateAsync: mutateMock, isPending: false }),
}))

vi.mock('../../../components/ui/use-toast', () => ({
  useToast: () => ({ toast: vi.fn(), toasts: [], dismiss: vi.fn() }),
}))

describe('PreferencesSection', () => {
  it('submits valid preferences', async () => {
    render(
      <LanguageProvider>
        <PreferencesSection />
      </LanguageProvider>
    )
    // Change language
    const langSelect = screen.getByLabelText('Idioma') as HTMLSelectElement
    fireEvent.change(langSelect, { target: { value: 'en-US' } })
    // Save
    const saveBtn = screen.getByText('Guardar')
    fireEvent.click(saveBtn)
    expect(mutateMock).toHaveBeenCalled()
  })
})