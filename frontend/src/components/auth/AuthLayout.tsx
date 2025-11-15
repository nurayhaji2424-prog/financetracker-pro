import { Outlet } from 'react-router-dom'
import { BanknotesIcon } from '@heroicons/react/24/outline'

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex">
      {/* Left side - Branding */}
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-20 xl:px-24 bg-gradient-to-br from-blue-600 to-purple-700">
        <div className="mx-auto w-full max-w-sm lg:w-96">
          <div className="text-center">
            <BanknotesIcon className="mx-auto h-16 w-16 text-white mb-4" />
            <h1 className="text-3xl font-bold text-white">FinanceTracker Pro</h1>
            <p className="mt-2 text-blue-100">
              Take control of your finances with our comprehensive tracking platform
            </p>
          </div>
          
          <div className="mt-12 space-y-6 text-blue-100">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center">
                  <span className="text-sm font-medium text-white">✓</span>
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-white">Track Expenses</h3>
                <p className="text-sm">Monitor your spending across multiple categories</p>
              </div>
            </div>
            
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center">
                  <span className="text-sm font-medium text-white">✓</span>
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-white">Budget Management</h3>
                <p className="text-sm">Set budgets and get alerts when you're close to limits</p>
              </div>
            </div>
            
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center">
                  <span className="text-sm font-medium text-white">✓</span>
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-white">Analytics & Reports</h3>
                <p className="text-sm">Gain insights with detailed charts and reports</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-20 xl:px-24 bg-white dark:bg-gray-900">
        <div className="mx-auto w-full max-w-sm lg:w-96">
          <Outlet />
        </div>
      </div>
    </div>
  )
}