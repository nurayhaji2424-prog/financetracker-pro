// User Types
export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: 'USER' | 'ADMIN'
  currency: string
  avatar?: string
  timezone: string
  language: string
  darkMode: boolean
  emailVerified: boolean
  createdAt: string
  updatedAt: string
}

// Account Types
export interface Account {
  id: string
  name: string
  type: AccountType
  balance: number
  currency: string
  isActive: boolean
  userId: string
  createdAt: string
  updatedAt: string
}

export type AccountType = 
  | 'CHECKING'
  | 'SAVINGS'
  | 'CREDIT_CARD'
  | 'INVESTMENT'
  | 'CASH'
  | 'OTHER'

// Transaction Types
export interface Transaction {
  id: string
  amount: number
  description?: string
  notes?: string
  type: TransactionType
  date: string
  currency: string
  userId: string
  accountId: string
  account: Account
  categoryId: string
  category: Category
  attachmentUrl?: string
  isRecurring: boolean
  recurringType?: RecurringType
  recurringEnd?: string
  parentTransactionId?: string
  createdAt: string
  updatedAt: string
}

export type TransactionType = 'INCOME' | 'EXPENSE'
export type RecurringType = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'

// Category Types
export interface Category {
  id: string
  name: string
  color: string
  icon: string
  type: TransactionType
  isDefault: boolean
  parentId?: string
  userId?: string
  parent?: Category
  children?: Category[]
  createdAt: string
  updatedAt: string
}

// Budget Types
export interface Budget {
  id: string
  name: string
  amount: number
  spent: number
  period: BudgetPeriod
  startDate: string
  endDate: string
  currency: string
  userId: string
  categoryId: string
  category: Category
  alertEnabled: boolean
  alertThreshold: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type BudgetPeriod = 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY'

// Notification Types
export interface Notification {
  id: string
  title: string
  message: string
  type: NotificationType
  read: boolean
  userId: string
  relatedId?: string
  relatedType?: string
  createdAt: string
}

export type NotificationType = 
  | 'BUDGET_ALERT'
  | 'TRANSACTION_ADDED'
  | 'MONTHLY_SUMMARY'
  | 'SECURITY_ALERT'
  | 'SYSTEM'

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

// Form Types
export interface LoginForm {
  email: string
  password: string
  rememberMe?: boolean
}

export interface RegisterForm {
  email: string
  password: string
  confirmPassword: string
  firstName: string
  lastName: string
  currency?: string
}

export interface TransactionForm {
  amount: number
  description?: string
  notes?: string
  type: TransactionType
  date: string
  accountId: string
  categoryId: string
  isRecurring?: boolean
  recurringType?: RecurringType
  recurringEnd?: string
}

export interface BudgetForm {
  name: string
  amount: number
  period: BudgetPeriod
  startDate: string
  endDate?: string
  categoryId: string
  alertEnabled?: boolean
  alertThreshold?: number
}

// Analytics Types
export interface AnalyticsData {
  totalIncome: number
  totalExpenses: number
  netIncome: number
  transactionCount: number
  averageTransaction: number
  topCategories: CategorySpending[]
  monthlyTrend: MonthlyData[]
  weeklyTrend: WeeklyData[]
}

export interface CategorySpending {
  categoryId: string
  categoryName: string
  categoryColor: string
  amount: number
  percentage: number
}

export interface MonthlyData {
  month: string
  income: number
  expenses: number
  net: number
}

export interface WeeklyData {
  week: string
  income: number
  expenses: number
  net: number
}

// Dashboard Types
export interface DashboardStats {
  totalBalance: number
  monthlyIncome: number
  monthlyExpenses: number
  budgetUtilization: number
  recentTransactions: Transaction[]
  upcomingBills: Transaction[]
  budgetAlerts: Budget[]
}

// Settings Types
export interface UserSettings {
  currency: string
  timezone: string
  language: string
  darkMode: boolean
  emailNotifications: boolean
  pushNotifications: boolean
  budgetAlerts: boolean
}

// Chart Types
export interface ChartData {
  labels: string[]
  datasets: ChartDataset[]
}

export interface ChartDataset {
  label: string
  data: number[]
  backgroundColor?: string | string[]
  borderColor?: string | string[]
  borderWidth?: number
  fill?: boolean
}