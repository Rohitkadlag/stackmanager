import api from '../client'

export const notificationsApi = {
  list: async (params: Record<string, any> = {}) => {
    const res = await api.get('/notifications/', { params })
    return res.data
  },
  markRead: async (id: string) => {
    const res = await api.put(`/notifications/${id}/read`)
    return res.data
  },
  markAllRead: async () => {
    const res = await api.put('/notifications/read-all')
    return res.data
  },
}
