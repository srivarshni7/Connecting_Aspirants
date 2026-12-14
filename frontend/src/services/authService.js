import api, { setTokens, clearTokens } from './api'

export const authService = {
  async login(email, password, role) {
    const res = await api.post('/auth/login', { email, password, role })
    const { access_token, refresh_token, user } = res.data.data
    setTokens({ access_token, refresh_token })
    return user
  },

  async logout() {
    try {
      await api.post('/auth/logout')
    } catch {
      // Logout should clear tokens regardless
    } finally {
      clearTokens()
    }
  },

  async changePassword(currentPassword, newPassword) {
    const res = await api.post('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    })
    return res.data
  },

  async refresh() {
    const res = await api.post('/auth/refresh')
    return res.data.data
  },
}
