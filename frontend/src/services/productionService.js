import api from './api'

export const productionService = {
  categories:    ()            => api.get('/production/categories'),
  listRecords:   (params = {}) => api.get('/production/records', { params }),
  getRecord:     (id)          => api.get(`/production/records/${id}`),
  createRecord:  (data)        => api.post('/production/records', data),
  updateRecord:  (id, data)    => api.patch(`/production/records/${id}`, data),
  getSummary:    (params = {}) => api.get('/production/summary', { params }),
  getConfig:     ()            => api.get('/production/config'),
  updateConfig:  (id, data)    => api.patch(`/production/config/${id}`, data),
}
