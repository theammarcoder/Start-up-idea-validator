import { getAuth, setAuth, clearAuth } from '../hooks/useAuthStore'

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000'

let refreshing: Promise<string | null> | null = null

async function refreshAccess(): Promise<string | null> {
  if (!refreshing) {
    const auth = getAuth()
    if (!auth?.refreshToken) return null
    refreshing = fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${auth.refreshToken}` }
    })
      .then(async (r) => {
        if (!r.ok) return null
        const data = await r.json()
        if (data?.access) {
          setAuth({ accessToken: data.access })
          return data.access as string
        }
        return null
      })
      .finally(() => { refreshing = null })
  }
  return refreshing
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const auth = getAuth()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> || {})
  }
  if (auth?.accessToken) headers['Authorization'] = `Bearer ${auth.accessToken}`
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers, mode: 'cors', credentials: 'omit' })
  if (res.status === 401) {
    const newToken = await refreshAccess()
    if (newToken) {
      const retryHeaders = { ...headers, Authorization: `Bearer ${newToken}` }
      const retry = await fetch(`${API_BASE_URL}${path}`, { ...init, headers: retryHeaders, mode: 'cors', credentials: 'omit' })
      return retry
    }
    clearAuth()
  }
  return res
}