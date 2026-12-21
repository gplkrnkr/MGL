import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '../api/client'
import type { Profile } from '../api/types'
import { DiscoverableCard } from './DiscoverableCard'

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  updateMyProfile: vi.fn(),
}))

const auth = vi.hoisted(() => ({ profile: null as Partial<Profile> | null, refresh: vi.fn() }))
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }))

function renderCard() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <DiscoverableCard />
    </QueryClientProvider>,
  )
}

describe('DiscoverableCard', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('is off until the worker opts in', () => {
    auth.profile = { phone: '+919800000001' }
    renderCard()
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    expect(screen.getByText(/phone number stays private/i)).toBeInTheDocument()
  })

  it('saves the choice and refreshes the profile', async () => {
    auth.profile = { phone: '+919800000001', discoverable: false }
    vi.mocked(apiClient.updateMyProfile).mockResolvedValue({} as Profile)
    renderCard()

    fireEvent.click(screen.getByRole('checkbox'))
    await waitFor(() => expect(apiClient.updateMyProfile).toHaveBeenCalledWith({ discoverable: true }))
    await waitFor(() => expect(auth.refresh).toHaveBeenCalled())
  })
})
