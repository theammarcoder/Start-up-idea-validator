import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

type User = { _id: string; email: string; name: string; isPro: boolean }
type AuthState = {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
}

type Actions = {
  setAuth: (payload: Partial<AuthState>) => void
  setUser: (user: User | null) => void
  clearAuth: () => void
}

const store = create<AuthState & Actions>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      setAuth: (payload) => set({ ...get(), ...payload }),
      setUser: (user) => set({ user }),
      clearAuth: () => set({ user: null, accessToken: null, refreshToken: null })
    }),
    {
      name: 'auth-storage',
      storage: typeof window !== 'undefined' ? createJSONStorage(() => localStorage) : undefined
    }
  )
)

export const useAuthStore = store
export function getAuth() { return store.getState() }
export function setAuth(payload: Partial<AuthState>) { store.getState().setAuth(payload) }
export function clearAuth() {
  // Clear all SWR caches to prevent stale data
  if (typeof window !== 'undefined') {
    // Clear SWR cache
    const cache = (window as any).__swr_cache__
    if (cache && typeof cache.clear === 'function') {
      cache.clear()
    } else if (cache && typeof cache.delete === 'function') {
      const keys = Array.from(cache.keys ? cache.keys() : [])
      keys.forEach(key => cache.delete(key))
    }
    
    // Clear localStorage
    localStorage.removeItem('chatState')
    localStorage.removeItem('auth-storage')
    
    // Clear session storage
    sessionStorage.clear()
  }
  
  // Clear store state
  store.getState().clearAuth()
}
export function setUser(user: User | null) { store.getState().setUser(user) }