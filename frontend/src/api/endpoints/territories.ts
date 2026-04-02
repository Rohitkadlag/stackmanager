import api from '../client'
import type { Territory, Store } from '@/types'

export const territoriesApi = {
  list: async (): Promise<Territory[]> => {
    const res = await api.get('/territories/')
    return res.data
  },
  create: async (data: any): Promise<Territory> => {
    const res = await api.post('/territories/', data)
    return res.data
  },
  listStores: async (territory_id?: string): Promise<Store[]> => {
    const res = await api.get('/territories/stores', { params: territory_id ? { territory_id } : {} })
    return res.data
  },
  createStore: async (data: any): Promise<Store> => {
    const res = await api.post('/territories/stores', data)
    return res.data
  },
  assignTerritory: async (data: any) => {
    const res = await api.post('/territories/assign-territory', data)
    return res.data
  },
  assignStore: async (data: any) => {
    const res = await api.post('/territories/assign-store', data)
    return res.data
  },
  assignAccount: async (data: any) => {
    const res = await api.post('/territories/assign-account', data)
    return res.data
  },
  getAssignments: async (type = 'territory') => {
    const res = await api.get('/territories/assignments', { params: { assignment_type: type } })
    return res.data
  },
}
