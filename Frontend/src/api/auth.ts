const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(
  /\/+$/,
  '',
)
const REFRESH_STORAGE_KEY = 'bz_refresh_token'

export interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
  timestamp: string
}

export interface ApiErrorBody {
  status: number
  error: string
  message: string
  path: string
  timestamp: string
  validationErrors?: Record<string, string>
}

export class ApiError extends Error {
  status: number
  body: ApiErrorBody
  retryAfterSeconds?: number

  constructor(status: number, body: ApiErrorBody, retryAfterSeconds?: number) {
    super(body.message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export interface UserResponse {
  id: string
  userId: string
  firstName: string
  lastName: string
  accountNumber: string
  mobileNumber: string
  address: string
  email: string
  role: 'ROLE_USER' | 'ROLE_ADMIN'
  enabled: boolean
  createdAt: string
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: 'Bearer'
  expiresInMs: number
  user: UserResponse
}

export interface RegisterRequest {
  firstName: string
  lastName: string
  accountNumber: string
  mobileNumber: string
  address: string
  email: string
  password: string
}

/* Matches Auth-Branch API_DOCUMENTATION.md (email OTP only) */
export interface RegisterResponse {
  userId: string
  email: string
  otpExpiresInMs: number
}

export interface ForgotPasswordResponse {
  userId: string
  expiresInMs: number
}

export interface HealthResponse {
  status: string
}

export type BackendCardType = 'PLATINUM' | 'GOLD' | 'VISA'
export type BackendCardStatus = 'PENDING_ACTIVATION' | 'ACTIVE'

export interface BackendCardResponse {
  id: string
  applicationId: string
  cardType: BackendCardType
  maskedCardNumber: string
  lastFour: string
  creditLimit: number
  currency: string
  status: BackendCardStatus
  issuedAt: string
  activatedAt: string | null
  pinLocked: boolean
}

export interface CardProductResponse {
  id: string
  cardType: BackendCardType
  displayName: string
  requiredScore: number
  creditLimit: number
  currency: string
}

/* Token storage: access token in memory; refresh token in sessionStorage */
let accessToken: string | null = null
let refreshToken: string | null = readStoredRefreshToken()
let unauthorizedHandler: (() => void) | null = null

function readStoredRefreshToken(): string | null {
  try {
    return window.sessionStorage.getItem(REFRESH_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setTokens(
  tokens: { accessToken: string; refreshToken: string } | null,
) {
  accessToken = tokens?.accessToken ?? null
  refreshToken = tokens?.refreshToken ?? null
  try {
    if (tokens?.refreshToken) {
      window.sessionStorage.setItem(REFRESH_STORAGE_KEY, tokens.refreshToken)
    } else {
      window.sessionStorage.removeItem(REFRESH_STORAGE_KEY)
    }
  } catch {
    /* ignore storage restrictions */
  }
}

export function hasStoredRefreshToken(): boolean {
  return Boolean(refreshToken)
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

function buildFallbackError(
  status: number,
  error: string,
  message: string,
  path: string,
): ApiErrorBody {
  return {
    status,
    error,
    message,
    path,
    timestamp: new Date().toISOString(),
  }
}

async function request<T>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; auth?: boolean } = {},
  retried = false,
): Promise<T> {
  let res: Response

  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(options.auth && accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError(
      0,
      buildFallbackError(
        0,
        'Network Error',
        `Unable to reach the server at ${BASE_URL}. You can use UI Demo Mode on the Login page to preview all flows.`,
        path,
      ),
    )
  }

  /* Attempt a single shared refresh on 401 for authenticated requests */
  if (res.status === 401 && options.auth && !retried && refreshToken) {
    const refreshed = await refreshOnce()
    if (refreshed) {
      return request<T>(path, options, true)
    }
    unauthorizedHandler?.()
  }

  const json = (await res.json().catch(() => null)) as
    | ApiEnvelope<T>
    | ApiErrorBody
    | null

  if (!res.ok) {
    const retryHeader = res.headers.get('Retry-After')
    const retryAfterSeconds = retryHeader ? Number(retryHeader) : undefined

    if (res.status === 429) {
      const waitMsg =
        retryAfterSeconds && Number.isFinite(retryAfterSeconds)
          ? `Too many requests. Please wait ${retryAfterSeconds} seconds and try again.`
          : 'Too many requests. Please wait a moment and try again.'
      const body =
        json && 'message' in json
          ? { ...(json as ApiErrorBody), message: waitMsg }
          : buildFallbackError(429, 'Too Many Requests', waitMsg, path)
      throw new ApiError(429, body, retryAfterSeconds)
    }

    const errorBody: ApiErrorBody =
      json && 'message' in json && 'status' in json
        ? (json as ApiErrorBody)
        : buildFallbackError(
            res.status,
            res.statusText || 'Error',
            res.status >= 500
              ? 'Something went wrong on the server. Please try again.'
              : 'Request failed. Please check your input and try again.',
            path,
          )

    throw new ApiError(res.status, errorBody, retryAfterSeconds)
  }

  return (json as ApiEnvelope<T>).data
}

/* Single shared refresh mutex because refresh tokens are single-use (rotated) */
let refreshingPromise: Promise<AuthResponse | null> | null = null

export function refreshSession(): Promise<AuthResponse | null> {
  if (!refreshToken) return Promise.resolve(null)

  refreshingPromise ??= (async () => {
    try {
      const data = await request<AuthResponse>('/api/v1/auth/refresh', {
        method: 'POST',
        body: { refreshToken },
      })
      setTokens(data)
      return data
    } catch {
      setTokens(null)
      return null
    } finally {
      refreshingPromise = null
    }
  })()

  return refreshingPromise
}

async function refreshOnce(): Promise<boolean> {
  const session = await refreshSession()
  return session !== null
}

const AUTH = '/api/v1/auth'

export const authApi = {
  register: (body: RegisterRequest) =>
    request<RegisterResponse>(`${AUTH}/register`, { body }),

  verifyRegistration: async (body: { userId: string; emailOtp: string }) => {
    const data = await request<AuthResponse>(`${AUTH}/register/verify`, {
      body: { ...body, userId: body.userId.trim().toUpperCase() },
    })
    setTokens(data)
    return data
  },

  login: async (body: { userId: string; password: string }) => {
    const data = await request<AuthResponse>(`${AUTH}/login`, {
      body: {
        userId: body.userId.trim().toUpperCase(),
        password: body.password,
      },
    })
    setTokens(data)
    return data
  },

  forgotPassword: async (body: {
    mobileNumber: string
    email: string
  }): Promise<ForgotPasswordResponse> => {
    /* Intentionally pick only non-sensitive fields; do not depend on resetToken */
    const data = await request<ForgotPasswordResponse>(
      `${AUTH}/forgot-password`,
      { body },
    )
    return {
      userId: data.userId,
      expiresInMs: data.expiresInMs,
    }
  },

  resetPassword: (body: { resetToken: string; newPassword: string }) =>
    request<null>(`${AUTH}/reset-password`, { body }),

  logout: async () => {
    const currentRefresh = refreshToken
    try {
      if (currentRefresh) {
        await request<null>(`${AUTH}/logout`, {
          body: { refreshToken: currentRefresh },
        })
      }
    } catch {
      /* Always clear local session even if server logout fails */
    } finally {
      setTokens(null)
    }
  },

  me: () => request<UserResponse>(`${AUTH}/me`, { method: 'GET', auth: true }),

  health: () => request<HealthResponse>('/api/v1/health', { method: 'GET' }),
}

export const cardsApi = {
  getMyCards: () =>
    request<BackendCardResponse[]>('/api/v1/cards', {
      method: 'GET',
      auth: true,
    }),

  getMyCardById: (id: string) =>
    request<BackendCardResponse>(`/api/v1/cards/${id}`, {
      method: 'GET',
      auth: true,
    }),

  getCardProducts: () =>
    request<CardProductResponse[]>('/api/v1/card-products', {
      method: 'GET',
      auth: true,
    }),
}

export function maskSensitiveValue(value: string, visibleEnd = 4): string {
  if (!value) return ''
  if (value.length <= visibleEnd) return value
  return `${'•'.repeat(value.length - visibleEnd)}${value.slice(-visibleEnd)}`
}

export function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function maskCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.length < 4) return digits
  const last4 = digits.slice(-4)
  return `4532  ••••  ••••  ${last4}`
}

export function getApiBaseUrl(): string {
  return BASE_URL
}
