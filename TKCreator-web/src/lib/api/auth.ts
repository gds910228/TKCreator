import { apiClient, ApiError } from './client'

export interface User {
  id: string
  phone: string
  email?: string
  username?: string
  avatar_url?: string
  plan_type: 'free' | 'starter' | 'pro' | 'enterprise'
  is_verified: boolean
  created_at: string
  credits?: number
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
}

export interface AuthResponse extends TokenResponse {
  user?: User
}

export const authApi = {
  // Send SMS verification code
  async sendSmsCode(phone: string): Promise<{ success: boolean; message: string }> {
    return apiClient.post('/api/v1/auth/send-code', { phone })
  },

  // Register with phone + code + password
  async register(phone: string, code: string, password: string): Promise<TokenResponse> {
    return apiClient.post('/api/v1/auth/register', { phone, code, password })
  },

  // Login with phone + verification code
  async loginWithCode(phone: string, code: string): Promise<TokenResponse> {
    return apiClient.post('/api/v1/auth/login', { phone, code })
  },

  // Login with phone + password
  async loginWithPassword(phone: string, password: string): Promise<TokenResponse> {
    return apiClient.post('/api/v1/auth/login-password', { phone, password })
  },

  // Refresh token
  async refreshToken(refreshToken: string): Promise<TokenResponse> {
    return apiClient.post('/api/v1/auth/refresh', { refresh_token: refreshToken })
  },

  // Logout
  async logout(): Promise<{ success: boolean }> {
    return apiClient.post('/api/v1/auth/logout')
  },

  // Get current user info
  async getCurrentUser(): Promise<User> {
    return apiClient.get('/api/v1/auth/me')
  },

  // Get user profile
  async getProfile(): Promise<User> {
    return apiClient.get('/api/v1/users/me')
  },

  // Update user profile
  async updateProfile(data: { username?: string; avatar_url?: string }): Promise<User> {
    return apiClient.put('/api/v1/users/me', data)
  },

  // Change password
  async changePassword(data: {
    current_password: string
    new_password: string
  }): Promise<{ success: boolean; message: string }> {
    return apiClient.post('/api/v1/auth/change-password', data)
  },

  // Forgot password flow -------------------------------------------------
  // Step 1: send reset verification code
  async sendResetCode(phone: string): Promise<{ success: boolean; message: string; dev_code?: string }> {
    return apiClient.post('/api/v1/auth/reset-password/send-code', { phone })
  },

  // Step 2: verify reset code
  async verifyResetCode(phone: string, code: string): Promise<{ success: boolean; message: string }> {
    return apiClient.post('/api/v1/auth/reset-password/verify', { phone, code })
  },

  // Step 3: reset password with phone + code + new password
  async resetPassword(data: {
    phone: string
    code: string
    new_password: string
  }): Promise<{ success: boolean; message: string }> {
    return apiClient.post('/api/v1/auth/reset-password', data)
  },
}

// Token management
export const tokenManager = {
  get(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem('token')
  },

  set(token: string): void {
    if (typeof window === 'undefined') return
    localStorage.setItem('token', token)
  },

  remove(): void {
    if (typeof window === 'undefined') return
    localStorage.removeItem('token')
  },

  isValid(): boolean {
    const token = this.get()
    return !!token
  },
}
