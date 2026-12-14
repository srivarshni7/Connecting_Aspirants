import api from './api'

export const settingsService = {
  getAll:    ()      => api.get('/settings'),
  getPublic: ()      => api.get('/settings/public'),
  update:    (data)  => api.patch('/settings', data),
  testEmail: ()      => api.post('/settings/test-email'),
  getDepts:  ()      => api.get('/departments'),
  createDept:(data)  => api.post('/departments', data),
  updateDept:(id, d) => api.patch(`/departments/${id}`, d),
  getFaqs:   ()      => api.get('/faqs'),
  createFaq: (data)  => api.post('/faqs', data),
  updateFaq: (id, d) => api.patch(`/faqs/${id}`, d),
  deleteFaq: (id)    => api.delete(`/faqs/${id}`),
}
