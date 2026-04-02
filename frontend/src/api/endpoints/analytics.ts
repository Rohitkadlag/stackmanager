import api from '../client'

export const analyticsApi = {
  pipeline: async () => {
    const res = await api.get('/analytics/pipeline')
    return res.data
  },
  products: async () => {
    const res = await api.get('/analytics/products')
    return res.data
  },
  territories: async () => {
    const res = await api.get('/analytics/territories')
    return res.data
  },
  hunters: async () => {
    const res = await api.get('/analytics/hunters')
    return res.data
  },
}
