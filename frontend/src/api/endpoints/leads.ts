import api from '../client'
import type { Lead, PaginatedResponse } from '@/types'

export const leadsApi = {
  list: async (params: Record<string, any> = {}): Promise<PaginatedResponse<Lead>> => {
    const res = await api.get('/leads/', { params })
    return res.data
  },
  get: async (id: string): Promise<Lead> => {
    const res = await api.get(`/leads/${id}`)
    return res.data
  },
  create: async (data: any): Promise<Lead> => {
    const res = await api.post('/leads/', data)
    return res.data
  },
  update: async (id: string, data: any): Promise<Lead> => {
    const res = await api.put(`/leads/${id}`, data)
    return res.data
  },
  assign: async (id: string, data: { hunter_id: string; reason?: string }): Promise<Lead> => {
    const res = await api.post(`/leads/${id}/assign`, data)
    return res.data
  },
  bulkAssign: async (data: { lead_ids: string[]; hunter_id: string; reason?: string }) => {
    const res = await api.post('/leads/bulk-assign', data)
    return res.data
  },
  reassign: async (id: string, data: { new_hunter_id: string; reason: string; transfer_mode?: string }): Promise<Lead> => {
    const res = await api.post(`/leads/${id}/reassign`, data)
    return res.data
  },
  updateStage: async (id: string, data: { stage: string; reason?: string }): Promise<Lead> => {
    const res = await api.put(`/leads/${id}/stage`, data)
    return res.data
  },
  getActivities: async (id: string) => {
    const res = await api.get(`/leads/${id}/activities`)
    return res.data
  },
  createActivity: async (id: string, data: any) => {
    const res = await api.post(`/leads/${id}/activities`, data)
    return res.data
  },
  export: async (params: Record<string, any> = {}) => {
    const res = await api.get('/leads/export', { params, responseType: 'blob' })
    return res.data
  },
}
