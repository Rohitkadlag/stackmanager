import api from '../client'
import type { Hunter, PaginatedResponse } from '@/types'

export const huntersApi = {
  list: async (params: Record<string, any> = {}): Promise<PaginatedResponse<Hunter>> => {
    const res = await api.get('/hunters/', { params })
    return res.data
  },
  get: async (id: string) => {
    const res = await api.get(`/hunters/${id}`)
    return res.data
  },
  getPerformance: async (id: string, period = 'monthly') => {
    const res = await api.get(`/hunters/${id}/performance`, { params: { period } })
    return res.data
  },
  getLeads: async (id: string, params: Record<string, any> = {}) => {
    const res = await api.get(`/hunters/${id}/leads`, { params })
    return res.data
  },
  addCoachingNote: async (id: string, note: string) => {
    const res = await api.post(`/hunters/${id}/coaching-notes`, { note })
    return res.data
  },
  update: async (id: string, data: Record<string, any>) => {
    const res = await api.put(`/hunters/${id}`, data)
    return res.data
  },
}
