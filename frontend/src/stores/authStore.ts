import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../api/client'

interface User {
  id: string
  email: string
  username: string
  full_name: string | null
  role: string
  is_active: boolean
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  register: (email: string, username: string, password: string, fullName?: string) => Promise<void>
  refreshAuth: () => Promise<void>
  updateUser: (updates: Partial<User>) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: true,
      
      login: async (email: string, password: string) => {
        try {
          // Use form data for OAuth2 endpoint
          const formData = new FormData()
          formData.append('username', email)
          formData.append('password', password)
          
          const response = await api.post('/api/v1/auth/login', formData, {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
          })
          
          const { access_token, refresh_token } = response.data
          
          // Set token in API client
          api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`
          
          // Fetch user info
          const userResponse = await api.get('/api/v1/auth/me')
          
          set({
            accessToken: access_token,
            refreshToken: refresh_token,
            user: userResponse.data,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (error) {
          set({ isLoading: false })
          throw error
        }
      },
      
      logout: () => {
        delete api.defaults.headers.common['Authorization']
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
        })
      },
      
      register: async (email: string, username: string, password: string, fullName?: string) => {
        await api.post('/api/v1/auth/register', {
          email,
          username,
          password,
          full_name: fullName,
        })
      },
      
      refreshAuth: async () => {
        const { refreshToken } = get()
        
        if (!refreshToken) {
          set({ isLoading: false, isAuthenticated: false })
          return
        }
        
        try {
          const response = await api.post('/api/v1/auth/refresh', null, {
            params: { refresh_token: refreshToken }
          })
          
          const { access_token, refresh_token } = response.data
          
          api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`
          
          const userResponse = await api.get('/api/v1/auth/me')
          
          set({
            accessToken: access_token,
            refreshToken: refresh_token,
            user: userResponse.data,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch {
          get().logout()
        }
      },
      
      updateUser: (updates: Partial<User>) => {
        set(state => ({
          user: state.user ? { ...state.user, ...updates } : null
        }))
      },
    }),
    {
      name: 'vulnscan-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.accessToken) {
          api.defaults.headers.common['Authorization'] = `Bearer ${state.accessToken}`
          state.refreshAuth()
        } else {
          state?.logout()
        }
      },
    }
  )
)
