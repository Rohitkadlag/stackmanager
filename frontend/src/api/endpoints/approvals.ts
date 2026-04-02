import api from '../client'
import type { Approval, PaginatedResponse } from '@/types'

export const approvalsApi = {
  list: async (params: Record<string, any> = {}): Promise<PaginatedResponse<Approval>> => {
    const res = await api.get('/approvals/', { params })
    return res.data
  },
  action: async (id: string, data: { action: string; notes?: string; escalate_to?: string }) => {
    const res = await api.post(`/approvals/${id}/action`, data)
    return res.data
  },
  getComments: async (id: string) => {
    const res = await api.get(`/approvals/${id}/comments`)
    return res.data
  },
  addComment: async (id: string, comment: string) => {
    const res = await api.post(`/approvals/${id}/comments`, null, { params: { comment } })
    return res.data
  },
}
