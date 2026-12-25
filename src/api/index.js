import http from './http'

export const authApi = {
  login: (data) => http.post('/auth/login', data),
  me: () => http.get('/auth/me'),
  logout: () => http.post('/auth/logout'),
  changePassword: (data) => http.post('/auth/change-password', data),
}

export const statsApi = {
  overview: (params) => http.get('/stats/overview', { params }),
  trend: (params) => http.get('/stats/trend', { params }),
  distribution: (params) => http.get('/stats/distribution', { params }),
  rank: (params) => http.get('/stats/rank', { params }),
}

export const faceApi = {
  captures: (params) => http.get('/face/captures', { params }),
  captureDetail: (id) => http.get(`/face/captures/${id}`),
  alarms: (params) => http.get('/alarms', { params }),
  alarmDetail: (id) => http.get(`/alarms/${id}`),
  updateAlarmStatus: (id, data) => http.put(`/alarms/${id}/status`, data),
}

export const libraryApi = {
  list: (params) => http.get('/face-libraries', { params }),
  options: () => http.get('/face-libraries/options'),
  detail: (id) => http.get(`/face-libraries/${id}`),
  create: (data) => http.post('/face-libraries', data),
  update: (id, data) => http.put(`/face-libraries/${id}`, data),
  disable: (id) => http.delete(`/face-libraries/${id}`),
  sync: (id) => http.post(`/face-libraries/${id}/sync`),
  syncFromEdge: () => http.post('/face-libraries/sync-from-edge'),
}

export const personApi = {
  list: (params) => http.get('/persons', { params }),
  detail: (id) => http.get(`/persons/${id}`),
  create: (data) => http.post('/persons', data),
  update: (id, data) => http.put(`/persons/${id}`, data),
  disable: (id) => http.delete(`/persons/${id}`),
  uploadPhoto: (id, file) => {
    const form = new FormData()
    form.append('file', file)
    return http.post(`/persons/${id}/photo`, form)
  },
  syncFromEdge: () => http.post('/persons/sync-from-edge'),
}

export const deviceApi = {
  devices: () => http.get('/devices'),
  createDevice: (data) => http.post('/devices', data),
  updateDevice: (id, data) => http.put(`/devices/${id}`, data),
  channels: () => http.get('/channels'),
  createChannel: (data) => http.post('/channels', data),
  updateChannel: (id, data) => http.put(`/channels/${id}`, data),
}

export const systemApi = {
  users: () => http.get('/system/users'),
  roles: () => http.get('/system/roles'),
  createUser: (data) => http.post('/system/users', data),
  updateUserStatus: (id, status) => http.put(`/system/users/${id}/status`, null, { params: { status } }),
  logs: (params) => http.get('/system/logs', { params }),
}

export const syncApi = {
  status: () => http.get('/sync/status'),
  trigger: (params) => http.post('/sync/trigger', null, { params }),
  librariesFromEdge: () => http.post('/sync/libraries-from-edge'),
  personsFromEdge: () => http.post('/sync/persons-from-edge'),
}

export { API_BASE } from './http'
