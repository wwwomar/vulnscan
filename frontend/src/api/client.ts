import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Response interceptor for handling errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    
    // Handle 401 errors (unauthorized)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      
      // Try to refresh the token
      const refreshToken = localStorage.getItem('vulnscan-auth')
      if (refreshToken) {
        try {
          const parsed = JSON.parse(refreshToken)
          if (parsed.state?.refreshToken) {
            const response = await api.post('/api/v1/auth/refresh', null, {
              params: { refresh_token: parsed.state.refreshToken }
            })
            
            const { access_token } = response.data
            api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`
            originalRequest.headers['Authorization'] = `Bearer ${access_token}`
            
            return api(originalRequest)
          }
        } catch {
          // Refresh failed, redirect to login
          localStorage.removeItem('vulnscan-auth')
          window.location.href = '/login'
        }
      }
    }
    
    return Promise.reject(error)
  }
)

export default api

// API endpoints
export const assetsApi = {
  list: (params?: Record<string, string>) => api.get('/api/v1/assets', { params }),
  get: (id: string) => api.get(`/api/v1/assets/${id}`),
  create: (data: unknown) => api.post('/api/v1/assets', data),
  update: (id: string, data: unknown) => api.patch(`/api/v1/assets/${id}`, data),
  delete: (id: string) => api.delete(`/api/v1/assets/${id}`),
  getServices: (id: string) => api.get(`/api/v1/assets/${id}/services`),
  getFindings: (id: string, params?: Record<string, string>) => 
    api.get(`/api/v1/assets/${id}/findings`, { params }),
}

export const scansApi = {
  list: (params?: Record<string, string>) => api.get('/api/v1/scans', { params }),
  get: (id: string) => api.get(`/api/v1/scans/${id}`),
  create: (data: unknown) => api.post('/api/v1/scans', data),
  cancel: (id: string) => api.post(`/api/v1/scans/${id}/cancel`),
}

export const vulnerabilitiesApi = {
  list: (params?: Record<string, string>) => api.get('/api/v1/vulnerabilities', { params }),
  get: (id: string) => api.get(`/api/v1/vulnerabilities/${id}`),
}

export const findingsApi = {
  list: (params?: Record<string, string>) => api.get('/api/v1/findings', { params }),
  get: (id: string) => api.get(`/api/v1/findings/${id}`),
  update: (id: string, data: unknown) => api.patch(`/api/v1/findings/${id}`, data),
  resolve: (id: string, notes?: string) => 
    api.post(`/api/v1/findings/${id}/resolve`, null, { params: { notes } }),
}

export const dashboardApi = {
  getStats: () => api.get('/api/v1/dashboard/stats'),
  getSeverityTrend: (days?: number) => 
    api.get('/api/v1/dashboard/severity-trend', { params: { days } }),
}

export const reportsApi = {
  getExecutiveSummary: () => api.get('/api/v1/reports/executive-summary'),
}
