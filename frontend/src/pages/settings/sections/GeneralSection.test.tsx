import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import { GeneralSection } from './GeneralSection'

const mutateMock = vi.fn().mockResolvedValue({ ok: true })

vi.mock('../../../features/settings/hooks', () => ({
  useGeneralSettings: () => ({ data: { company_name: 'Acme', timezone: 'America/Santiago', locale: 'es-CL', date_format: 'DD/MM/YYYY', theme: 'auto' }, isLoading: false }),
  useUpdateGeneralSettings: () => ({ mutateAsync: mutateMock, isPending: false }),
}))

vi.mock('../../../components/ui/use-toast', () => ({
  useToast: () => ({ toast: vi.fn(), toasts: [], dismiss: vi.fn() }),
}))

describe('GeneralSection', () => {
  it('shows validation error for short company_name', () => {
    render(<GeneralSection />)
    const nameInput = screen.getByLabelText('Nombre de la empresa') as HTMLInputElement
    fireEvent.change(nameInput, { target: { value: 'A' } })
    const saveBtn = screen.getByText('Guardar')
    fireEvent.click(saveBtn)
    expect(screen.getByText('Nombre muy corto')).toBeInTheDocument()
  })

  it('submits valid data', async () => {
    render(<GeneralSection />)
    const nameInput = screen.getByLabelText('Nombre de la empresa') as HTMLInputElement
    fireEvent.change(nameInput, { target: { value: 'Acme Corp' } })
    const saveBtn = screen.getByText('Guardar')
    fireEvent.click(saveBtn)
    expect(mutateMock).toHaveBeenCalled()
  })
})