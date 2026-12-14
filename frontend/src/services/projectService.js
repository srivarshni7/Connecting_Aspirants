import api from './api'

export const projectService = {
  list:        (params = {}) => api.get('/projects', { params }),
  get:         (id)          => api.get(`/projects/${id}`),
  update:      (id, data)    => api.patch(`/projects/${id}`, data),
  myList:      ()            => api.get('/projects/my'),
  getTasks:    (id)          => api.get(`/projects/${id}/tasks`),
  addTask:     (id, data)    => api.post(`/projects/${id}/tasks`, data),
  assign:      (id, data)    => api.post(`/projects/${id}/assignments`, data),
  getActivity: (id)          => api.get(`/projects/${id}/activity`),
}
