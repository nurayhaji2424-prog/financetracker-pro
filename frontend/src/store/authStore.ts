import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { User, LoginForm, RegisterForm } from '../types'
import { authApi } from '../services/api'
import toast from 'react-hot-toast'

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (data: LoginForm) => Promise<void>
  register: (data: RegisterForm) => Promise<void>
  logout: () => void
  forgotPassword: (email: string) => Promise<void>
  resetPassword: (token: string, password: string) => Promise<void>
  updateProfile: (data: Partial<User>) => Promise<void>
  initializeAuth: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      initializeAuth: () => {
        const token = localStorage.getItem('auth-token')
        if (token) {
          set({ token, isAuthenticated: true })
          // Verify token validity and get user info
          authApi.getProfile()
            .then(user => {
              set({ user })
            })
            .catch(() => {
              // Token is invalid, clear it
              localStorage.removeItem('auth-token')
              set({ token: null, isAuthenticated: false, user: null })
            })
        }
      },

      login: async (data: LoginForm) => {
        try {
          set({ isLoading: true })
          const response = await authApi.login(data)
          const { user, token } = response.data
          
          localStorage.setItem('auth-token', token)
          set({ user, token, isAuthenticated: true })
          
          toast.success(`Welcome back, ${user.firstName}!`)
        } catch (error: any) {
          toast.error(error.response?.data?.error || 'Login failed')
          throw error
        } finally {
          set({ isLoading: false })
        }
      },

      register: async (data: RegisterForm) => {
        try {
          set({ isLoading: true })
          const response = await authApi.register(data)
          const { user, token } = response.data
          
          localStorage.setItem('auth-token', token)
          set({ user, token, isAuthenticated: true })
          
          toast.success(`Welcome to FinanceTracker, ${user.firstName}!`)
        } catch (error: any) {
          toast.error(error.response?.data?.error || 'Registration failed')
          throw error
        } finally {
          set({ isLoading: false })
        }
      },

      logout: () => {
        localStorage.removeItem('auth-token')
        set({ user: null, token: null, isAuthenticated: false })
        toast.success('Logged out successfully')
      },

      forgotPassword: async (email: string) => {
        try {
          set({ isLoading: true })
          await authApi.forgotPassword(email)
          toast.success('Password reset link sent to your email')
        } catch (error: any) {
          toast.error(error.response?.data?.error || 'Failed to send reset email')
          throw error
        } finally {
          set({ isLoading: false })
        }
      },

      resetPassword: async (token: string, password: string) => {
        try {
          set({ isLoading: true })
          await authApi.resetPassword(token, password)
          toast.success('Password reset successfully')
        } catch (error: any) {
          toast.error(error.response?.data?.error || 'Failed to reset password')
          throw error
        } finally {
          set({ isLoading: false })
        }
      },

      updateProfile: async (data: Partial<User>) => {
        try {
          set({ isLoading: true })
          const response = await authApi.updateProfile(data)
          const updatedUser = response.data
          
          set({ user: updatedUser })
          toast.success('Profile updated successfully')
        } catch (error: any) {
          toast.error(error.response?.data?.error || 'Failed to update profile')
          throw error
        } finally {
          set({ isLoading: false })
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)