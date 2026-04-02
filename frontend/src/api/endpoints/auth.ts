import api from '../client'
import type { AuthTokens, User } from '@/types'

export const authApi = {
  login: async (email: string, password: string, tenant_slug: string): Promise<AuthTokens> => {
    const res = await api.post('/auth/login', { email, password, tenant_slug })
    return res.data
  },
  register: async (data: { email: string; password: string; full_name: string; role: string; tenant_slug: string }): Promise<AuthTokens> => {
    const res = await api.post('/auth/register', data)
    return res.data
  },
  getMe: async (): Promise<User> => {
    const res = await api.get('/auth/me')
    return res.data
  },
  refresh: async (refresh_token: string): Promise<AuthTokens> => {
    const res = await api.post('/auth/refresh', { refresh_token })
    return res.data
  },
}
