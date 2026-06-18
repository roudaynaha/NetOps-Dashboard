import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Intercepteur pour ajouter le token automatiquement
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Intercepteur pour gérer les erreurs d'auth
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (data) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
}

// ─── Devices ──────────────────────────────────────────────────────────────────
export const deviceService = {
  list: (params) => api.get('/devices/', { params }),
  get: (id) => api.get(`/devices/${id}`),
  create: (data) => api.post('/devices/', data),
  update: (id, data) => api.put(`/devices/${id}`, data),
  delete: (id) => api.delete(`/devices/${id}`),
  ping: (id) => api.post(`/devices/${id}/ping`),
  history: (id, limit = 50) => api.get(`/devices/${id}/history`, { params: { limit } }),
  ipInfo: (id) => api.get(`/devices/${id}/ip-info`),
}

// ─── Monitoring ───────────────────────────────────────────────────────────────
export const monitoringService = {
  checkAll: () => api.post('/monitoring/check-all'),
  status: () => api.get('/monitoring/status'),
  history: (hours = 24) => api.get('/monitoring/history', { params: { hours } }),
  alerts: (limit = 20) => api.get('/monitoring/alerts', { params: { limit } }),
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const dashboardService = {
  stats: () => api.get('/dashboard/stats'),
  logs: (limit = 50) => api.get('/dashboard/logs', { params: { limit } }),
  chartData: (hours = 24) => api.get('/dashboard/monitoring-chart', { params: { hours } }),
}

export default api
