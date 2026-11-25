const DEFAULT_API_BASE = '/api'
const SESSION_KEY = 'nextmillion_admin_session'
const THEME_KEY = 'nextmillion_theme'

export function getSavedSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveSession(session) {
  try {
    if (session) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } else {
      sessionStorage.removeItem(SESSION_KEY)
    }
  } catch (err) {
    console.error('Failed to update session in sessionStorage', err)
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY)
  } catch {}
}

export function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark'
    }
  } catch {}
  return 'light'
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme)
    }
  } catch {}
}

/**
 * Normalizes API URL ensuring base and path combine without duplicate segments.
 * Handles paths starting with /admin, /api/admin, or raw relative paths.
 */
export function buildApiUrl(path, query = '') {
  let base = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE).trim().replace(/\/$/, '')
  let cleanPath = (path || '').trim()

  if (!cleanPath.startsWith('/')) {
    cleanPath = '/' + cleanPath
  }

  // If base already ends with /api and cleanPath starts with /api/, deduplicate
  if (base.endsWith('/api') && cleanPath.startsWith('/api/')) {
    cleanPath = cleanPath.slice(4) // keeps leading slash
  }

  // If base ends with /admin and cleanPath starts with /admin/, deduplicate
  if (base.endsWith('/admin') && cleanPath.startsWith('/admin/')) {
    cleanPath = cleanPath.slice(6)
  }

  const queryPrefix = cleanPath.includes('?') ? '&' : '?'
  return `${base}${cleanPath}${query ? queryPrefix + query : ''}`
}

export async function api(path, { token, method = 'GET', body, query = '', onUnauthorized } = {}) {
  const url = buildApiUrl(path, query)
  const headers = { Accept: 'application/json' }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (netErr) {
    const err = new Error(`Network error: unable to reach API endpoint at ${url}. Ensure the backend is running and allows this origin.`)
    err.original = netErr
    throw err
  }

  // Handle 401 Session Expiration
  if (response.status === 401) {
    clearSession()
    if (onUnauthorized) onUnauthorized()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nextmillion:unauthorized'))
    }
    const err = new Error('Your session has expired or is invalid. Please sign in again.')
    err.status = 401
    throw err
  }

  const text = await response.text()
  let data
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }

  if (!response.ok) {
    const message = data?.error?.message || data?.message || `Request failed (${response.status})`
    const error = new Error(message)
    error.status = response.status
    error.payload = data
    throw error
  }

  return data
}

export function prettyJson(v) {
  return JSON.stringify(v, null, 2)
}

export function titleCase(v = '') {
  return String(v)
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function formatPaise(paise) {
  if (typeof paise !== 'number') return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(paise / 100)
}

export function pickItems(data) {
  if (Array.isArray(data)) return data
  if (!data || typeof data !== 'object') return []
  for (const key of [
    'items', 'data', 'results', 'requests', 'reports', 'payments',
    'articles', 'issues', 'logs', 'enquiries', 'sources', 'versions',
    'audits', 'questions', 'projects', 'developers', 'markets'
  ]) {
    if (Array.isArray(data[key])) return data[key]
  }
  return [data]
}
