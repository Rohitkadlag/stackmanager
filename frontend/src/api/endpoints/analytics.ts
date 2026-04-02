import api from '../client'

export const analyticsApi = {
  pipeline: async () => {
    const res = await api.get('/analytics/pipeline')
    return res.data
  },
  products: async (params?: { period_days?: number; territory_id?: string }) => {
    const res = await api.get('/analytics/products', { params })
    return res.data
  },
  territories: async (params?: { period_days?: number }) => {
    const res = await api.get('/analytics/territories', { params })
    return res.data
  },
  hunters: async (params?: { period_days?: number }) => {
    const res = await api.get('/analytics/hunters', { params })
    return res.data
  },
  discounts: async (params?: { period_days?: number }) => {
    const res = await api.get('/analytics/discounts', { params })
    return res.data
  },
  auditLogs: async (params?: { entity_type?: string; entity_id?: string; action?: string; page?: number; page_size?: number }) => {
    const res = await api.get('/audit-logs/', { params })
    return res.data
  },
}
