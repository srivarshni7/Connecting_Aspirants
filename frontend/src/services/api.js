import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

// ── Request interceptor: attach JWT ─────────────
api.interceptors.request.use(
  config => {
    const token = getAccessToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => Promise.reject(error)
)

// ── Response interceptor: handle 401, normalize errors ──
api.interceptors.response.use(
  response => response,
  async error => {
    const original = error.config

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      try {
        const refreshToken = getRefreshToken()
        if (!refreshToken) {
          clearTokens()
          window.location.href = '/login'
          return Promise.reject(error)
        }
        const res = await axios.post(`${BASE_URL}/auth/refresh`, {}, {
          headers: { Authorization: `Bearer ${refreshToken}` },
        })
        const { access_token } = res.data.data
        setAccessToken(access_token)
        original.headers.Authorization = `Bearer ${access_token}`
        return api(original)
      } catch {
        clearTokens()
        window.location.href = '/login'
        return Promise.reject(error)
      }
    }

    // Normalize error message
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred'
    error.displayMessage = message
    return Promise.reject(error)
  }
)

// ── Token management ─────────────────────────────
// Tokens stored in module-level variables (not localStorage).
// The refresh token is kept in sessionStorage only as a fallback.
let _accessToken = null

export function setTokens({ access_token, refresh_token }) {
  _accessToken = access_token
  if (refresh_token) {
    sessionStorage.setItem('ca_refresh', refresh_token)
  }
}

export function setAccessToken(token) {
  _accessToken = token
}

export function getAccessToken() {
  return _accessToken
}

export function getRefreshToken() {
  return sessionStorage.getItem('ca_refresh')
}

export function clearTokens() {
  _accessToken = null
  sessionStorage.removeItem('ca_refresh')
}

export default api
