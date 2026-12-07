import axios, { type InternalAxiosRequestConfig } from 'axios'
import { normalizeApiError, ApiError } from './apiError'
import { parseRetryAfter, reportBusy } from './loadSignal'

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean
  _busyRetries?: number
}

/** Reads are retried after the wait the server asks for; writes are not, so nothing is done twice. */
const MAX_BUSY_RETRIES = 2
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Inject callbacks at app startup to avoid a circular dependency on the Redux store.
let getAccessToken: () => string | null = () => null
let onUnauthorized: () => void = () => undefined
let tryRefreshToken: (() => Promise<string | null>) | null = null
let refreshInFlight: Promise<string | null> | null = null

export function configureApiAuth(
  getToken: () => string | null,
  unauthorized: () => void,
  refreshAccessToken?: () => Promise<string | null>,
) {
  getAccessToken = getToken
  onUnauthorized = unauthorized
  tryRefreshToken = refreshAccessToken ?? null
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || undefined,
  timeout: 30000,
  headers: { Accept: 'application/json' },
})

/** Seconds until a JWT expires, or null when the token cannot be read. */
function secondsLeft(token: string): number | null {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const payload = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return typeof payload.exp === 'number' ? payload.exp - Date.now() / 1000 : null
  } catch {
    return null
  }
}

function sharedRefresh(): Promise<string | null> {
  if (!tryRefreshToken) return Promise.resolve(null)
  refreshInFlight ??= tryRefreshToken().finally(() => {
    refreshInFlight = null
  })
  return refreshInFlight
}

/**
 * The access token to use right now, refreshed first when it is about to expire. For requests that
 * cannot go through axios, such as the notification stream (fetch streaming carries the header; EventSource cannot).
 */
export async function currentAccessToken(forceRefresh = false): Promise<string | null> {
  const token = getAccessToken()
  if (forceRefresh) return (await sharedRefresh()) ?? null
  if (!token) return null
  const left = secondsLeft(token)
  return left !== null && left < 15 ? (await sharedRefresh()) ?? token : token
}

apiClient.interceptors.request.use(async (config) => {
  if (!config.baseURL) throw new ApiError('Set VITE_API_BASE_URL before using the backend API.')
  let token = getAccessToken()
  const url = config.url ?? ''
  // Refresh before sending when the access token is (nearly) expired, so the server never sees a stale
  // token — this is what turned sign-out into a 401. Login and refresh themselves never wait on it.
  const refreshable = !url.includes('/auth/login') && !url.includes('/auth/refresh')
  if (token && refreshable) {
    const left = secondsLeft(token)
    if (left !== null && left < 15) token = (await sharedRefresh()) ?? token
  }
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const normalized = normalizeApiError(error)
    // A client-side timeout is the same story as a gateway 504 for the person waiting: show the banner (Playbook D-09).
    if (axios.isAxiosError(error) && error.code === 'ECONNABORTED' && !error.response) {
      reportBusy({ status: 504, retryAfterSeconds: 1, at: Date.now() })
    }
    if ((normalized.status === 429 || normalized.status === 503 || normalized.status === 504) && axios.isAxiosError(error)) {
      const wait = parseRetryAfter(error.response?.headers?.['retry-after'])
      reportBusy({ status: normalized.status, retryAfterSeconds: wait, at: Date.now() })
      const config = error.config as RetryableConfig | undefined
      const method = (config?.method ?? 'get').toLowerCase()
      if (config && normalized.status !== 504 && (method === 'get' || method === 'head')
        && (config._busyRetries ?? 0) < MAX_BUSY_RETRIES) {
        config._busyRetries = (config._busyRetries ?? 0) + 1
        // A little jitter so the waiting tabs do not all come back in the same millisecond.
        await sleep(wait * 1000 + Math.random() * 400)
        return apiClient.request(config)
      }
    }
    if (normalized.status === 401 && axios.isAxiosError(error) && error.config) {
      const config = error.config as RetryableConfig
      const url = config.url ?? ''
      const isAuthCall = url.includes('/auth/login') || url.includes('/auth/refresh') || url.includes('/auth/logout')
      if (!isAuthCall && !config._retried && tryRefreshToken) {
        config._retried = true
        const refreshed = await sharedRefresh()
        if (refreshed) {
          config.headers.set('Authorization', `Bearer ${refreshed}`)
          return apiClient.request(config)
        }
      }
      if (!isAuthCall) onUnauthorized()
    } else if (normalized.status === 401) {
      onUnauthorized()
    }
    return Promise.reject(normalized)
  },
)
