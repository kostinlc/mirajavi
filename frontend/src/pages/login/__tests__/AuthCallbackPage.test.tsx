import React from 'react'
import { render, waitFor } from '@testing-library/react'
import { AuthCallbackPage } from '../AuthCallbackPage'
import { ToastProvider } from '../../../components/ui/use-toast'
import { useSessionStore } from '../../../store/session'

describe('AuthCallbackPage (smoke)', () => {
  beforeEach(() => {
    // Reset token before each test
    useSessionStore.getState().logout()
    // Push a URL with a simulated token
    window.history.pushState({}, '', '/auth/callback?token=simulated_token_123')
  })

  it('saves token from query string', async () => {
    render(
      <ToastProvider>
        <AuthCallbackPage />
      </ToastProvider>
    )

    await waitFor(() => {
      expect(useSessionStore.getState().token).toBe('simulated_token_123')
    })
  })
})