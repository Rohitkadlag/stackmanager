import api from '../client'
import type { PriceList, DiscountRule } from '@/types'

export const pricingApi = {
  listPriceLists: async (): Promise<PriceList[]> => {
    const res = await api.get('/pricing/price-lists')
    return res.data
  },
  createPriceList: async (data: any): Promise<PriceList> => {
    const res = await api.post('/pricing/price-lists', data)
    return res.data
  },
  listDiscountRules: async (active_only = true): Promise<DiscountRule[]> => {
    const res = await api.get('/pricing/discount-rules', { params: { active_only } })
    return res.data
  },
  createDiscountRule: async (data: any): Promise<DiscountRule> => {
    const res = await api.post('/pricing/discount-rules', data)
    return res.data
  },
  updateDiscountRule: async (id: string, data: any): Promise<DiscountRule> => {
    const res = await api.put(`/pricing/discount-rules/${id}`, data)
    return res.data
  },
  deactivateDiscountRule: async (id: string): Promise<DiscountRule> => {
    const res = await api.post(`/pricing/discount-rules/${id}/deactivate`)
    return res.data
  },
  updatePriceList: async (id: string, data: any): Promise<PriceList> => {
    const res = await api.put(`/pricing/price-lists/${id}`, data)
    return res.data
  },
  deactivatePriceList: async (id: string): Promise<PriceList> => {
    const res = await api.post(`/pricing/price-lists/${id}/deactivate`)
    return res.data
  },
}
