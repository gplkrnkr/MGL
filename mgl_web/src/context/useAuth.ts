import { createContext, useContext } from 'react'
import type { Profile } from '../api/types'

interface AuthContextValue {
  profile: Profile | null
  loading: boolean
  loginAsWorker: (firebaseIdToken: string) => Promise<Profile>
  loginAsEmployer: (firebaseIdToken: string) => Promise<Profile>
  logout: () => Promise<void>
  refresh: () => Promise<Profile | null>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
