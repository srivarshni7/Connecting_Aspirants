import api from './api'

export const employeeService = {
  list:   (params = {}) => api.get('/employees', { params }),
  get:    (id)          => api.get(`/employees/${id}`),
  create: (data)        => api.post('/employees', data),
  update: (id, data)    => api.patch(`/employees/${id}`, data),
  me:     ()            => api.get('/employees/me'),
}
