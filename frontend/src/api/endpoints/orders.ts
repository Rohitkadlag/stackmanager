import api from '../client'
import type { Order, PaginatedResponse } from '@/types'

export const ordersApi = {
  list: async (params: Record<string, any> = {}): Promise<PaginatedResponse<Order>> => {
    const res = await api.get('/orders/', { params })
    return res.data
  },
  get: async (id: string) => {
    const res = await api.get(`/orders/${id}`)
    return res.data
  },
}
