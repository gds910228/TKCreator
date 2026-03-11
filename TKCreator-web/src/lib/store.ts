import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { User, authApi, tokenManager } from '@/lib/api'

interface AuthState {
  user: User | null
  token: string | null
  refreshToken: string | null
  isLoading: boolean
  isAuthenticated: boolean
  error: string | null

  // Actions
  sendCode: (phone: string) => Promise<void>
  register: (phone: string, code: string, password: string) => Promise<void>
  loginWithCode: (phone: string, code: string) => Promise<void>
  loginWithPassword: (phone: string, password: string) => Promise<void>
  logout: () => void
  fetchUser: () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      isLoading: false,
      isAuthenticated: false,
      error: null,

      sendCode: async (phone: string) => {
        set({ isLoading: true, error: null })
        try {
          await authApi.sendSmsCode(phone)
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : '发送验证码失败'
          set({ error: message })
          throw error
        } finally {
          set({ isLoading: false })
        }
      },

      register: async (phone: string, code: string, password: string) => {
        set({ isLoading: true, error: null })
        try {
          const response = await authApi.register(phone, code, password)
          tokenManager.set(response.access_token)

          // Fetch user info after registration
          const user = await authApi.getCurrentUser()

          set({
            user,
            token: response.access_token,
            refreshToken: response.refresh_token,
            isAuthenticated: true,
          })
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : '注册失败'
          set({ error: message })
          throw error
        } finally {
          set({ isLoading: false })
        }
      },

      loginWithCode: async (phone: string, code: string) => {
        set({ isLoading: true, error: null })
        try {
          const response = await authApi.loginWithCode(phone, code)
          tokenManager.set(response.access_token)

          const user = await authApi.getCurrentUser()

          set({
            user,
            token: response.access_token,
            refreshToken: response.refresh_token,
            isAuthenticated: true,
          })
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : '登录失败'
          set({ error: message })
          throw error
        } finally {
          set({ isLoading: false })
        }
      },

      loginWithPassword: async (phone: string, password: string) => {
        set({ isLoading: true, error: null })
        try {
          const response = await authApi.loginWithPassword(phone, password)
          tokenManager.set(response.access_token)

          const user = await authApi.getCurrentUser()

          set({
            user,
            token: response.access_token,
            refreshToken: response.refresh_token,
            isAuthenticated: true,
          })
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : '登录失败'
          set({ error: message })
          throw error
        } finally {
          set({ isLoading: false })
        }
      },

      logout: () => {
        tokenManager.remove()
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          error: null,
        })
      },

      fetchUser: async () => {
        const token = get().token || tokenManager.get()
        if (!token) return

        set({ isLoading: true })
        try {
          const user = await authApi.getCurrentUser()
          console.log('[Store] User fetched successfully:', user.phone)
          set({ user, isAuthenticated: true })
        } catch (error: any) {
          console.error('[Store] Failed to fetch user:', error)
          // 只有在token确实无效时才清除状态，避免因临时网络错误而登出
          if (error.status === 401) {
            console.warn('[Store] Token invalid, clearing auth state')
            tokenManager.remove()
            set({ user: null, token: null, isAuthenticated: false })
          }
          // 其他错误（网络错误、服务器错误等）不清除状态
        } finally {
          set({ isLoading: false })
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
