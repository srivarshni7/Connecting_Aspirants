import api from './api'

export const quotationService = {
  list:    (params = {}) => api.get('/quotations', { params }),
  get:     (id)          => api.get(`/quotations/${id}`),
  create:  (data)        => api.post('/quotations', data),
  update:  (id, data)    => api.patch(`/quotations/${id}`, data),
  send:    (id)          => api.post(`/quotations/${id}/send`),
  respond: (id, data)    => api.post(`/quotations/${id}/response`, data),
  myList:  ()            => api.get('/quotations/my'),
}
