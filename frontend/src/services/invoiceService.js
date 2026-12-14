import api from './api'

export const invoiceService = {
  list:    (params = {}) => api.get('/invoices', { params }),
  get:     (id)          => api.get(`/invoices/${id}`),
  update:  (id, data)    => api.patch(`/invoices/${id}`, data),
  myList:  ()            => api.get('/invoices/my'),
  pay:     (data)        => api.post('/payments', data),
}
