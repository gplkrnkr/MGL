import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '../../api/client'
import type { EmployerProfile } from '../../api/types'
import { AuthProvider } from '../../context/AuthContext'
import { CompanyProfile } from './EmployerPortal'

vi.mock('../../api/client')

const company: EmployerProfile = {
  id: 'e1',
  profileId: 'p1',
  companyName: 'Prestige',
  companyDescription: 'Builders',
  website: null,
  gstin: null,
  contactName: 'Asha',
  contactPhone: null,
  city: 'Bengaluru',
  createdAt: '2026-12-15T00:00:00Z',
}

describe('CompanyProfile', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear()
  })

  it('fills in the saved company, saves a change and shows what the server stored', async () => {
    let stored = company
    vi.mocked(apiClient.getEmployerProfile).mockImplementation(async () => stored)
    vi.mocked(apiClient.updateEmployerProfile).mockImplementation(async (payload) => {
      stored = { ...stored, ...payload, city: 'Mysuru (stored)' }
      return stored
    })
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <AuthProvider>
            <CompanyProfile />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    const city = await screen.findByDisplayValue('Bengaluru')
    expect(screen.getByDisplayValue('Prestige')).toBeInTheDocument()
    fireEvent.change(city, { target: { value: 'Mysuru' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() =>
      expect(apiClient.updateEmployerProfile).toHaveBeenCalledWith({
        companyName: 'Prestige',
        companyDescription: 'Builders',
        website: '',
        gstin: '',
        contactName: 'Asha',
        contactPhone: '',
        city: 'Mysuru',
      }),
    )
    expect(await screen.findByText('Saved.')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Mysuru (stored)')).toBeInTheDocument()
  })
})
