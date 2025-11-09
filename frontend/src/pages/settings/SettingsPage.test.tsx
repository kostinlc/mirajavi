import React from 'react'
import { render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import { SettingsPage } from './SettingsPage'

vi.mock('../../features/auth/hooks', () => ({
  useMe: () => ({ data: { role: 'admin' }, isLoading: false }),
}))

vi.mock('../../providers/LanguageProvider', () => ({
  useLanguage: () => ({ t: (k: string) => (k === 'settings' ? 'Configuración' : k) }),
}))

describe('SettingsPage', () => {
  it('renders for admin', () => {
    render(<SettingsPage />)
    expect(screen.getByText('Configuración')).toBeInTheDocument()
    // Tabs
    expect(screen.getByText('Configuración / General')).toBeInTheDocument()
  })

  it('redirects non-admin users', () => {
    const replaceSpy = vi.spyOn(window.location, 'replace')
    // Override mock to non-admin
    vi.doMock('../../features/auth/hooks', () => ({
      useMe: () => ({ data: { role: 'user' }, isLoading: false }),
    }))
    const { unmount } = render(<SettingsPage />)
    expect(replaceSpy).toHaveBeenCalledWith('/dashboard')
    unmount()
    replaceSpy.mockRestore()
  })
})