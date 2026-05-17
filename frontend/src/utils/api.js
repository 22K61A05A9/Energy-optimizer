import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

const api = axios.create({ baseURL: BASE })

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/login'
  }
  return Promise.reject(err)
})

export default api

export const authApi = {
  register: d  => api.post('/auth/register', d),
  login:    d  => api.post('/auth/login', d),
  me:       () => api.get('/auth/me'),
}

export const billsApi = {
  getAll:    ()   => api.get('/bills/'),
  addManual: d    => api.post('/bills/manual', d),
  upload:    fd   => api.post('/bills/upload', fd),   // FormData — no Content-Type override needed
  dashboard: ()   => api.get('/bills/dashboard'),
  breakdown: ()   => api.get('/bills/breakdown'),
  delete:    id   => api.delete(`/bills/${id}`),
}

export const appliancesApi = {
  getAll:    ()       => api.get('/appliances/'),
  getPresets:()       => api.get('/appliances/presets'),
  add:       d        => api.post('/appliances/', d),
  update:    (id, d)  => api.put(`/appliances/${id}`, d),
  delete:    id       => api.delete(`/appliances/${id}`),
}

export const recsApi = {
  getAll:      ()  => api.get('/recommendations/'),
  generate:    ()  => api.post('/recommendations/generate'),
  toggleFollow: id => api.patch(`/recommendations/${id}/follow`),
}

export const chatApi = {
  send: msg => api.post('/chatbot/', { message: msg }),
}

export const communityApi = {
  getTips:     ()  => api.get('/community/'),
  postTip:     d   => api.post('/community/', d),
  like:        id  => api.post(`/community/${id}/like`),
  leaderboard: ()  => api.get('/community/leaderboard'),
}

export const alertsApi = {
  getAll:     ()  => api.get('/alerts/'),
  checkSpike: ()  => api.get('/alerts/check-spike'),
  markRead:   id  => api.patch(`/alerts/${id}/read`),
}
