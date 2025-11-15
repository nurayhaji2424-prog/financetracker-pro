import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export class DashboardController {
  // Get dashboard stats
  static async getDashboardStats(req: Request, res: Response) {
    try {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      // Get user accounts
      const accounts = await prisma.account.findMany({
        where: {
          userId: req.userId,
          isActive: true,
        },
      });

      // Calculate total balance
      const totalBalance = accounts.reduce((sum, account) => sum + account.balance.toNumber(), 0);

      // Get monthly transactions
      const monthlyTransactions = await prisma.transaction.findMany({
        where: {
          userId: req.userId,
          date: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
        include: {
          category: true,
          account: true,
        },
      });

      // Calculate monthly income and expenses
      const monthlyIncome = monthlyTransactions
        .filter(t => t.type === 'INCOME')
        .reduce((sum, t) => sum + t.amount.toNumber(), 0);

      const monthlyExpenses = monthlyTransactions
        .filter(t => t.type === 'EXPENSE')
        .reduce((sum, t) => sum + t.amount.toNumber(), 0);

      // Get recent transactions (last 10)
      const recentTransactions = await prisma.transaction.findMany({
        where: {
          userId: req.userId,
        },
        include: {
          category: true,
          account: true,
        },
        orderBy: { date: 'desc' },
        take: 10,
      });

      // Get upcoming recurring transactions
      const upcomingBills = await prisma.transaction.findMany({
        where: {
          userId: req.userId,
          isRecurring: true,
          type: 'EXPENSE',
        },
        include: {
          category: true,
          account: true,
        },
        take: 5,
      });

      // Get active budgets with alerts
      const budgets = await prisma.budget.findMany({
        where: {
          userId: req.userId,
          isActive: true,
          startDate: { lte: now },
          endDate: { gte: now },
        },
        include: {
          category: true,
        },
      });

      // Calculate budget utilization and find budgets needing alerts
      const budgetAlerts = budgets.filter(budget => {
        const spentPercentage = (budget.spent.toNumber() / budget.amount.toNumber()) * 100;
        return spentPercentage >= budget.alertThreshold.toNumber();
      });

      const totalBudgetAmount = budgets.reduce((sum, budget) => sum + budget.amount.toNumber(), 0);
      const totalBudgetSpent = budgets.reduce((sum, budget) => sum + budget.spent.toNumber(), 0);
      const budgetUtilization = totalBudgetAmount > 0 ? (totalBudgetSpent / totalBudgetAmount) * 100 : 0;

      // Get spending by category for the current month
      const categorySpending = monthlyTransactions
        .filter(t => t.type === 'EXPENSE')
        .reduce((acc, t) => {
          const categoryId = t.categoryId;
          if (!acc[categoryId]) {
            acc[categoryId] = {
              categoryId,
              categoryName: t.category.name,
              categoryColor: t.category.color,
              amount: 0,
            };
          }
          acc[categoryId].amount += t.amount.toNumber();
          return acc;
        }, {} as any);

      const topSpendingCategories = Object.values(categorySpending)
        .map((cat: any) => ({
          ...cat,
          percentage: monthlyExpenses > 0 ? (cat.amount / monthlyExpenses) * 100 : 0,
        }))
        .sort((a: any, b: any) => b.amount - a.amount)
        .slice(0, 5);

      // Get weekly trend for the current month
      const weeklyTrend = [];
      const weeksInMonth = Math.ceil(endOfMonth.getDate() / 7);
      
      for (let week = 0; week < weeksInMonth; week++) {
        const weekStart = new Date(startOfMonth.getTime() + week * 7 * 24 * 60 * 60 * 1000);
        const weekEnd = new Date(Math.min(
          weekStart.getTime() + 7 * 24 * 60 * 60 * 1000,
          endOfMonth.getTime()
        ));

        const weekTransactions = monthlyTransactions.filter(t => 
          t.date >= weekStart && t.date < weekEnd
        );

        const weekIncome = weekTransactions
          .filter(t => t.type === 'INCOME')
          .reduce((sum, t) => sum + t.amount.toNumber(), 0);

        const weekExpenses = weekTransactions
          .filter(t => t.type === 'EXPENSE')
          .reduce((sum, t) => sum + t.amount.toNumber(), 0);

        weeklyTrend.push({
          week: `Week ${week + 1}`,
          income: weekIncome,
          expenses: weekExpenses,
          net: weekIncome - weekExpenses,
        });
      }

      res.json({
        success: true,
        data: {
          totalBalance,
          monthlyIncome,
          monthlyExpenses,
          budgetUtilization,
          recentTransactions,
          upcomingBills,
          budgetAlerts,
          topSpendingCategories,
          weeklyTrend,
          accounts,
        },
      });

    } catch (error) {
      logger.error('Get dashboard stats error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Get spending overview for charts
  static async getSpendingOverview(req: Request, res: Response) {
    try {
      const { period = '6m' } = req.query;
      
      let startDate: Date;
      const endDate = new Date();

      switch (period) {
        case '3m':
          startDate = new Date(endDate.getFullYear(), endDate.getMonth() - 3, 1);
          break;
        case '6m':
          startDate = new Date(endDate.getFullYear(), endDate.getMonth() - 6, 1);
          break;
        case '1y':
          startDate = new Date(endDate.getFullYear() - 1, endDate.getMonth(), 1);
          break;
        default:
          startDate = new Date(endDate.getFullYear(), endDate.getMonth() - 6, 1);
      }

      // Get transactions in period
      const transactions = await prisma.transaction.findMany({
        where: {
          userId: req.userId,
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
        include: {
          category: true,
        },
      });

      // Group by month
      const monthlyData: { [key: string]: { income: number; expenses: number } } = {};
      
      transactions.forEach(transaction => {
        const monthKey = `${transaction.date.getFullYear()}-${String(transaction.date.getMonth() + 1).padStart(2, '0')}`;
        
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = { income: 0, expenses: 0 };
        }
        
        if (transaction.type === 'INCOME') {
          monthlyData[monthKey].income += transaction.amount.toNumber();
        } else {
          monthlyData[monthKey].expenses += transaction.amount.toNumber();
        }
      });

      // Convert to array format
      const monthlyTrend = Object.entries(monthlyData)
        .map(([month, data]) => ({
          month,
          income: data.income,
          expenses: data.expenses,
          net: data.income - data.expenses,
        }))
        .sort((a, b) => a.month.localeCompare(b.month));

      res.json({
        success: true,
        data: {
          monthlyTrend,
        },
      });

    } catch (error) {
      logger.error('Get spending overview error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }
}