import { useQuery } from '@tanstack/react-query'
import { budgetApi } from '../services/api'
import { formatCurrency } from '../utils'
import { PlusIcon } from '@heroicons/react/24/outline'

export default function Budgets() {
  const { data: budgetsData, isLoading } = useQuery({
    queryKey: ['budgets'],
    queryFn: budgetApi.getBudgets,
  })

  const budgets = budgetsData?.data || []

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Budgets</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Set and track your spending limits
          </p>
        </div>
        <button className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700">
          <PlusIcon className="h-4 w-4 mr-2" />
          Create Budget
        </button>
      </div>

      {/* Budgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {budgets.length > 0 ? (
          budgets.map((budget: any) => {
            const percentage = (budget.spent / budget.amount) * 100
            const remaining = budget.amount - budget.spent
            
            return (
              <div key={budget.id} className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <span 
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white text-sm"
                        style={{ backgroundColor: budget.category.color }}
                      >
                        {budget.category.icon}
                      </span>
                    </div>
                    <div className="ml-3 w-0 flex-1">
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                        {budget.name}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {budget.category.name}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">Progress</span>
                      <span className={`font-medium ${
                        percentage >= 100 
                          ? 'text-red-600 dark:text-red-400'
                          : percentage >= 80 
                          ? 'text-yellow-600 dark:text-yellow-400'
                          : 'text-green-600 dark:text-green-400'
                      }`}>
                        {percentage.toFixed(0)}%
                      </span>
                    </div>
                    <div className="mt-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          percentage >= 100
                            ? 'bg-red-500'
                            : percentage >= 80
                            ? 'bg-yellow-500'
                            : 'bg-green-500'
                        }`}
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Spent</p>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {formatCurrency(budget.spent, budget.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Remaining</p>
                      <p className={`text-sm font-semibold ${
                        remaining < 0 
                          ? 'text-red-600 dark:text-red-400' 
                          : 'text-green-600 dark:text-green-400'
                      }`}>
                        {formatCurrency(remaining, budget.currency)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Budget: {formatCurrency(budget.amount, budget.currency)} / {budget.period.toLowerCase()}
                    </p>
                  </div>
                </div>
              </div>
            )
          })
        ) : (
          <div className="col-span-full">
            <div className="text-center py-12">
              <div className="mx-auto h-12 w-12 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
                <PlusIcon className="h-6 w-6 text-gray-400" />
              </div>
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No budgets</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Get started by creating your first budget.
              </p>
              <div className="mt-6">
                <button className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700">
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Create Budget
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}