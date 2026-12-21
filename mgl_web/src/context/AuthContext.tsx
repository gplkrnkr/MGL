import { useEffect, useState, type ReactNode } from 'react'
import { getMyProfile, logoutSession, selectEmployerRole, verifyFirebaseToken } from '../api/client'
import axios from 'axios'
import { dropLegacyToken, isSignedIn, markSignedIn, markSignedOut } from '../lib/session'
import { WrongRoleError } from '../lib/roleError'
import type { Profile } from '../api/types'
import { AuthContext } from './useAuth'

/** Ends the session: the backend clears its HttpOnly cookie, the browser drops the hint. */
async function endSession(): Promise<void> {
  markSignedOut()
  try {
    await logoutSession()
  } catch {
    // Offline or already signed out: the cookie expires on its own.
  }
}

/** Who is signed in. If the backend won't say, the session is over. */
async function fetchProfile(): Promise<Profile | null> {
  try {
    return await getMyProfile()
  } catch {
    await endSession()
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  // Signed-out visitors have nothing to wait for.
  const [loading, setLoading] = useState(isSignedIn)

  const refresh = async (): Promise<Profile | null> => {
    const me = isSignedIn() ? await fetchProfile() : null
    setProfile(me)
    return me
  }

  useEffect(() => {
    dropLegacyToken()
    if (!isSignedIn()) return
    void fetchProfile().then((me) => {
      setProfile(me)
      setLoading(false)
    })
  }, [])

  const loginAsWorker = async (firebaseIdToken: string) => {
    await verifyFirebaseToken(firebaseIdToken)
    markSignedIn()
    const me = await getMyProfile()
    if (me.isEmployer) {
      // One number, one role: don't leave an employer signed in on the worker side.
      await endSession()
      setProfile(null)
      throw new WrongRoleError('employer')
    }
    setProfile(me)
    return me
  }

  const loginAsEmployer = async (firebaseIdToken: string) => {
    await verifyFirebaseToken(firebaseIdToken)
    markSignedIn()
    let me: Profile
    try {
      me = await selectEmployerRole()
    } catch (err) {
      await endSession()
      setProfile(null)
      // 409: the backend says this number already belongs to a worker.
      if (axios.isAxiosError(err) && err.response?.status === 409) throw new WrongRoleError('worker')
      throw err
    }
    setProfile(me)
    return me
  }

  const logout = async () => {
    setProfile(null)
    await endSession()
  }

  return (
    <AuthContext.Provider value={{ profile, loading, loginAsWorker, loginAsEmployer, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}
