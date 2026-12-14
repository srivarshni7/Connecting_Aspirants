import api from './api'

export const clientService = {
  list:   (params = {}) => api.get('/clients', { params }),
  get:    (id)          => api.get(`/clients/${id}`),
  update: (id, data)    => api.patch(`/clients/${id}`, data),
  me:     ()            => api.get('/clients/me'),
}
