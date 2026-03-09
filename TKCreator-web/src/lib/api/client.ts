const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8010'

interface RequestOptions extends RequestInit {
  token?: string
}

// Flag to prevent multiple refresh attempts at once
let isRefreshing = false
// Queue of failed requests to retry after refresh
let failedQueue: Array<{
  resolve: (value: any) => void
  reject: (reason: any) => void
}> = []

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token)
    }
  })

  failedQueue = []
}

class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
  }

  private getHeaders(token?: string): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    // Also try to get token from localStorage (client-side only)
    if (typeof window !== 'undefined') {
      const storedToken = localStorage.getItem('token')
      if (storedToken) {
        headers['Authorization'] = `Bearer ${storedToken}`
      }
    }

    return headers
  }

  private async refreshAccessToken(): Promise<string> {
    if (typeof window === 'undefined') {
      throw new Error('Cannot refresh token on server side')
    }

    // Get refresh token from zustand persist storage (from localStorage)
    const authStorage = localStorage.getItem('auth-storage')
    if (!authStorage) {
      throw new Error('No auth storage found')
    }

    const authData = JSON.parse(authStorage)
    const refreshToken = authData?.state?.refreshToken

    if (!refreshToken) {
      throw new Error('No refresh token available')
    }

    // Call refresh endpoint
    const response = await fetch(`${this.baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })

    if (!response.ok) {
      throw new Error('Failed to refresh token')
    }

    const data = await response.json()
    const newAccessToken = data.access_token
    const newRefreshToken = data.refresh_token

    // Update tokens in localStorage (both token and auth-storage)
    localStorage.setItem('token', newAccessToken)

    // Update zustand persist storage
    authData.state.token = newAccessToken
    authData.state.refreshToken = newRefreshToken
    localStorage.setItem('auth-storage', JSON.stringify(authData))

    return newAccessToken
  }

  async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { token, ...fetchOptions } = options

    const url = `${this.baseUrl}${endpoint}`
    const headers = this.getHeaders(token)

    const response = await fetch(url, {
      ...fetchOptions,
      headers: {
        ...headers,
        ...fetchOptions.headers,
      },
    })

    if (response.status === 401) {
      // Token expired, try to refresh
      if (isRefreshing) {
        // If already refreshing, add this request to the queue
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            // Retry with new token
            const newHeaders = this.getHeaders(token as string)
            return fetch(url, {
              ...fetchOptions,
              headers: {
                ...newHeaders,
                ...fetchOptions.headers,
              },
            })
          })
          .then((res) => res.json())
          .catch((err) => {
            throw err
          })
      }

      isRefreshing = true

      try {
        const newToken = await this.refreshAccessToken()
        processQueue(null, newToken)

        // Retry original request with new token
        const newHeaders = this.getHeaders(newToken)
        const retryResponse = await fetch(url, {
          ...fetchOptions,
          headers: {
            ...newHeaders,
            ...fetchOptions.headers,
          },
        })

        if (!retryResponse.ok) {
          const error = await retryResponse.json().catch(() => ({
            detail: 'An error occurred'
          }))
          throw new ApiError(retryResponse.status, error.detail || 'Request failed')
        }

        return retryResponse.json()
      } catch (error) {
        processQueue(error, null)
        // Clear auth and redirect to login
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token')
          localStorage.removeItem('auth-storage')
          window.location.href = '/login'
        }
        throw error
      } finally {
        isRefreshing = false
      }
    }

    if (!response.ok) {
      const error = await response.json().catch(() => {
        console.error('[API Client] Failed to parse error response as JSON')
        return { detail: 'An error occurred' }
      })
      console.error('[API Client] Error response:', {
        status: response.status,
        statusText: response.statusText,
        error
      })

      // Handle different error response formats
      const errorMessage =
        error.detail || // FastAPI default format
        error.error?.message || // Custom exception handler format
        error.message || // Direct message field
        'Request failed'

      throw new ApiError(response.status, errorMessage)
    }

    return response.json()
  }

  async get<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'GET' })
  }

  async post<T>(endpoint: string, data?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async put<T>(endpoint: string, data?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async delete<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' })
  }
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

export const apiClient = new ApiClient(API_BASE_URL)
