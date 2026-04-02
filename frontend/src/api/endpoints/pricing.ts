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
}
