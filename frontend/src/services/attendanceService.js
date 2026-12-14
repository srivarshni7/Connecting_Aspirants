import api from './api'

export const attendanceService = {
  list:    (params = {}) => api.get('/attendance', { params }),
  record:  (data)        => api.post('/attendance', data),
  bulk:    (records)     => api.post('/attendance/bulk', { records }),
  update:  (id, data)    => api.patch(`/attendance/${id}`, data),
  summary: (params = {}) => api.get('/attendance/summary', { params }),
}
