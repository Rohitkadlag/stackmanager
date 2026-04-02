import api from '../client'
import type { Product, PaginatedResponse } from '@/types'

export const productsApi = {
  list: async (params: Record<string, any> = {}): Promise<PaginatedResponse<Product>> => {
    const res = await api.get('/products/', { params })
    return res.data
  },
  get: async (id: string) => {
    const res = await api.get(`/products/${id}`)
    return res.data
  },
  create: async (data: any): Promise<Product> => {
    const res = await api.post('/products/', data)
    return res.data
  },
  update: async (id: string, data: any): Promise<Product> => {
    const res = await api.put(`/products/${id}`, data)
    return res.data
  },
  listCategories: async () => {
    const res = await api.get('/products/categories/list')
    return res.data
  },
  createCategory: async (data: any) => {
    const res = await api.post('/products/categories', data)
    return res.data
  },
  activate: async (id: string) => {
    const res = await api.post(`/products/${id}/activate`)
    return res.data
  },
  deactivate: async (id: string) => {
    const res = await api.post(`/products/${id}/deactivate`)
    return res.data
  },
  export: async (params: Record<string, any> = {}) => {
    const res = await api.get('/products/export', { params, responseType: 'blob' })
    return res.data
  },
}
