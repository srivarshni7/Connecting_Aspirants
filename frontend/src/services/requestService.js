import api from './api'

export const requestService = {
  list: (params = {}) => api.get('/requests', { params }),
  get:  (id)          => api.get(`/requests/${id}`),
  updateStatus: (id, status, extra = {}) =>
    api.patch(`/requests/${id}/status`, { status, ...extra }),
  updateNotes: (id, internal_notes) =>
    api.patch(`/requests/${id}/notes`, { internal_notes }),
}
