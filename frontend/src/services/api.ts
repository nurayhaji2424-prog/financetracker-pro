import axios from 'axios'
import { 
  User, 
  LoginForm, 
  RegisterForm, 
  Transaction, 
  TransactionForm,
  Account,
  Category,
  Budget,
  BudgetForm,
  Notification,
  AnalyticsData,
  DashboardStats,
  PaginatedResponse,
  ApiResponse
} from '../types'

// Create axios instance
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth-token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth-token')
      window.location.href = '/auth/login'
    }
    return Promise.reject(error)
  }
)

// Auth API
export const authApi = {
  login: (data: LoginForm) => 
    api.post<ApiResponse<{ user: User; token: string }>>('/auth/login', data),
  
  register: (data: RegisterForm) => 
    api.post<ApiResponse<{ user: User; token: string }>>('/auth/register', data),
  
  forgotPassword: (email: string) => 
    api.post<ApiResponse>('/auth/forgot-password', { email }),
  
  resetPassword: (token: string, password: string) => 
    api.post<ApiResponse>('/auth/reset-password', { token, password }),
  
  getProfile: () => 
    api.get<ApiResponse<User>>('/auth/profile'),
  
  updateProfile: (data: Partial<User>) => 
    api.put<ApiResponse<User>>('/auth/profile', data),
  
  changePassword: (oldPassword: string, newPassword: string) => 
    api.post<ApiResponse>('/auth/change-password', { oldPassword, newPassword }),
}

// Transactions API
export const transactionsApi = {
  getAll: (params?: {
    page?: number
    limit?: number
    type?: string
    category?: string
    dateFrom?: string
    dateTo?: string
    search?: string
  }) => 
    api.get<ApiResponse<PaginatedResponse<Transaction>>>('/transactions', { params }),
  
  getById: (id: string) => 
    api.get<ApiResponse<Transaction>>(`/transactions/${id}`),
  
  create: (data: TransactionForm) => 
    api.post<ApiResponse<Transaction>>('/transactions', data),
  
  update: (id: string, data: Partial<TransactionForm>) => 
    api.put<ApiResponse<Transaction>>(`/transactions/${id}`, data),
  
  delete: (id: string) => 
    api.delete<ApiResponse>(`/transactions/${id}`),
  
  getRecent: (limit = 5) => 
    api.get<ApiResponse<Transaction[]>>(`/transactions/recent?limit=${limit}`),
  
  export: (format: 'csv' | 'pdf', params?: any) => 
    api.get(`/transactions/export/${format}`, { params, responseType: 'blob' }),
}

// Accounts API
export const accountsApi = {
  getAll: () => 
    api.get<ApiResponse<Account[]>>('/accounts'),
  
  getById: (id: string) => 
    api.get<ApiResponse<Account>>(`/accounts/${id}`),
  
  create: (data: Omit<Account, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => 
    api.post<ApiResponse<Account>>('/accounts', data),
  
  update: (id: string, data: Partial<Account>) => 
    api.put<ApiResponse<Account>>(`/accounts/${id}`, data),
  
  delete: (id: string) => 
    api.delete<ApiResponse>(`/accounts/${id}`),
}

// Categories API
export const categoriesApi = {
  getAll: (type?: 'INCOME' | 'EXPENSE') => 
    api.get<ApiResponse<Category[]>>('/categories', { params: { type } }),
  
  getById: (id: string) => 
    api.get<ApiResponse<Category>>(`/categories/${id}`),
  
  create: (data: Omit<Category, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => 
    api.post<ApiResponse<Category>>('/categories', data),
  
  update: (id: string, data: Partial<Category>) => 
    api.put<ApiResponse<Category>>(`/categories/${id}`, data),
  
  delete: (id: string) => 
    api.delete<ApiResponse>(`/categories/${id}`),
}

// Budgets API
export const budgetsApi = {
  getAll: (params?: { period?: string; active?: boolean }) => 
    api.get<ApiResponse<Budget[]>>('/budgets', { params }),
  
  getById: (id: string) => 
    api.get<ApiResponse<Budget>>(`/budgets/${id}`),
  
  create: (data: BudgetForm) => 
    api.post<ApiResponse<Budget>>('/budgets', data),
  
  update: (id: string, data: Partial<BudgetForm>) => 
    api.put<ApiResponse<Budget>>(`/budgets/${id}`, data),
  
  delete: (id: string) => 
    api.delete<ApiResponse>(`/budgets/${id}`),
  
  getAlerts: () => 
    api.get<ApiResponse<Budget[]>>('/budgets/alerts'),
}

// Analytics API
export const analyticsApi = {
  getDashboard: () => 
    api.get<ApiResponse<DashboardStats>>('/analytics/dashboard'),
  
  getOverview: (period = '30d') => 
    api.get<ApiResponse<AnalyticsData>>(`/analytics/overview?period=${period}`),
  
  getCategoryBreakdown: (type: 'INCOME' | 'EXPENSE', period = '30d') => 
    api.get<ApiResponse<any>>(`/analytics/categories?type=${type}&period=${period}`),
  
  getTrends: (period = '12m') => 
    api.get<ApiResponse<any>>(`/analytics/trends?period=${period}`),
}

// Notifications API
export const notificationsApi = {
  getAll: (params?: { page?: number; limit?: number; unread?: boolean }) => 
    api.get<ApiResponse<PaginatedResponse<Notification>>>('/notifications', { params }),
  
  markAsRead: (id: string) => 
    api.patch<ApiResponse>(`/notifications/${id}/read`),
  
  markAllAsRead: () => 
    api.patch<ApiResponse>('/notifications/read-all'),
  
  delete: (id: string) => 
    api.delete<ApiResponse>(`/notifications/${id}`),
}

// Admin API
export const adminApi = {
  getUsers: (params?: { page?: number; limit?: number; search?: string }) => 
    api.get<ApiResponse<PaginatedResponse<User>>>('/admin/users', { params }),
  
  updateUser: (id: string, data: Partial<User>) => 
    api.put<ApiResponse<User>>(`/admin/users/${id}`, data),
  
  deleteUser: (id: string) => 
    api.delete<ApiResponse>(`/admin/users/${id}`),
  
  getStats: () => 
    api.get<ApiResponse<any>>('/admin/stats'),
}

// Dashboard API
export const dashboardApi = {
  getStats: async () => {
    const response = await api.get('/dashboard/stats')
    return response.data
  },

  getSpendingOverview: async (period: string = '6m') => {
    const response = await api.get(`/dashboard/spending-overview?period=${period}`)
    return response.data
  },
}

// Transaction API
export const transactionApi = {
  getTransactions: async (params?: any) => {
    const response = await api.get('/transactions', { params })
    return response.data
  },

  getTransaction: async (id: string) => {
    const response = await api.get(`/transactions/${id}`)
    return response.data
  },

  createTransaction: async (data: any) => {
    const response = await api.post('/transactions', data)
    return response.data
  },

  updateTransaction: async (id: string, data: any) => {
    const response = await api.put(`/transactions/${id}`, data)
    return response.data
  },

  deleteTransaction: async (id: string) => {
    const response = await api.delete(`/transactions/${id}`)
    return response.data
  },

  getAnalytics: async (period?: string) => {
    const response = await api.get('/transactions/analytics', { params: { period } })
    return response.data
  },
}

// Budget API
export const budgetApi = {
  getBudgets: async () => {
    const response = await api.get('/budgets')
    return response.data
  },

  createBudget: async (data: any) => {
    const response = await api.post('/budgets', data)
    return response.data
  },

  updateBudget: async (id: string, data: any) => {
    const response = await api.put(`/budgets/${id}`, data)
    return response.data
  },

  deleteBudget: async (id: string) => {
    const response = await api.delete(`/budgets/${id}`)
    return response.data
  },

  getBudgetPerformance: async (id: string) => {
    const response = await api.get(`/budgets/${id}/performance`)
    return response.data
  },
}

// Category API
export const categoryApi = {
  getCategories: async () => {
    const response = await api.get('/categories')
    return response.data
  },

  createCategory: async (data: any) => {
    const response = await api.post('/categories', data)
    return response.data
  },

  updateCategory: async (id: string, data: any) => {
    const response = await api.put(`/categories/${id}`, data)
    return response.data
  },

  deleteCategory: async (id: string) => {
    const response = await api.delete(`/categories/${id}`)
    return response.data
  },
}

// Account API
export const accountApi = {
  getAccounts: async () => {
    const response = await api.get('/accounts')
    return response.data
  },

  createAccount: async (data: any) => {
    const response = await api.post('/accounts', data)
    return response.data
  },

  updateAccount: async (id: string, data: any) => {
    const response = await api.put(`/accounts/${id}`, data)
    return response.data
  },

  deleteAccount: async (id: string) => {
    const response = await api.delete(`/accounts/${id}`)
    return response.data
  },
}

export default api