import api from './api'
import { DashboardStats } from '../types'

export const dashboardApi = {
  getStats: async () => {
    const response = await api.get<{ data: DashboardStats }>('/dashboard/stats')
    return response.data
  },

  getSpendingOverview: async (period: string = '6m') => {
    const response = await api.get(`/dashboard/spending-overview?period=${period}`)
    return response.data
  },
}