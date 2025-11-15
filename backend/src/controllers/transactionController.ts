import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export class TransactionController {
  // Get all transactions for user
  static async getTransactions(req: Request, res: Response) {
    try {
      const { page = 1, limit = 20, type, categoryId, accountId, startDate, endDate, search } = req.query;
      const offset = (Number(page) - 1) * Number(limit);

      // Build where clause
      const where: any = {
        userId: req.userId,
      };

      if (type && type !== 'ALL') {
        where.type = type;
      }

      if (categoryId) {
        where.categoryId = categoryId;
      }

      if (accountId) {
        where.accountId = accountId;
      }

      if (startDate || endDate) {
        where.date = {};
        if (startDate) where.date.gte = new Date(startDate as string);
        if (endDate) where.date.lte = new Date(endDate as string);
      }

      if (search) {
        where.OR = [
          { description: { contains: search as string, mode: 'insensitive' } },
          { notes: { contains: search as string, mode: 'insensitive' } },
        ];
      }

      // Get transactions with pagination
      const [transactions, total] = await Promise.all([
        prisma.transaction.findMany({
          where,
          include: {
            category: true,
            account: true,
          },
          orderBy: { date: 'desc' },
          skip: offset,
          take: Number(limit),
        }),
        prisma.transaction.count({ where }),
      ]);

      const pages = Math.ceil(total / Number(limit));

      res.json({
        success: true,
        data: {
          data: transactions,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total,
            pages,
          },
        },
      });

    } catch (error) {
      logger.error('Get transactions error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Get transaction by ID
  static async getTransaction(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const transaction = await prisma.transaction.findFirst({
        where: {
          id,
          userId: req.userId,
        },
        include: {
          category: true,
          account: true,
        },
      });

      if (!transaction) {
        return res.status(404).json({ 
          success: false, 
          error: 'Transaction not found' 
        });
      }

      res.json({
        success: true,
        data: transaction,
      });

    } catch (error) {
      logger.error('Get transaction error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Create new transaction
  static async createTransaction(req: Request, res: Response) {
    try {
      const {
        amount,
        description,
        notes,
        type,
        date,
        accountId,
        categoryId,
        currency,
        isRecurring,
        recurringType,
        recurringEnd,
      } = req.body;

      // Verify account belongs to user
      const account = await prisma.account.findFirst({
        where: {
          id: accountId,
          userId: req.userId,
        },
      });

      if (!account) {
        return res.status(404).json({ 
          success: false, 
          error: 'Account not found' 
        });
      }

      // Create transaction
      const transaction = await prisma.transaction.create({
        data: {
          amount: parseFloat(amount),
          description,
          notes,
          type,
          date: new Date(date),
          accountId,
          categoryId,
          currency: currency || account.currency,
          isRecurring: isRecurring || false,
          recurringType,
          recurringEnd: recurringEnd ? new Date(recurringEnd) : null,
          userId: req.userId,
        },
        include: {
          category: true,
          account: true,
        },
      });

      // Update account balance
      const balanceChange = type === 'INCOME' ? parseFloat(amount) : -parseFloat(amount);
      await prisma.account.update({
        where: { id: accountId },
        data: {
          balance: {
            increment: balanceChange,
          },
        },
      });

      // Update budget spent amount if it's an expense
      if (type === 'EXPENSE') {
        await TransactionController.updateBudgetSpent(req.userId, categoryId, parseFloat(amount));
      }

      // Create notification
      await prisma.notification.create({
        data: {
          title: `${type === 'INCOME' ? 'Income' : 'Expense'} Added`,
          message: `${currency || account.currency} ${amount} ${type === 'INCOME' ? 'received' : 'spent'} on ${description || 'transaction'}`,
          type: 'TRANSACTION_ADDED',
          userId: req.userId,
          relatedId: transaction.id,
          relatedType: 'transaction',
        },
      });

      res.status(201).json({
        success: true,
        data: transaction,
        message: 'Transaction created successfully',
      });

    } catch (error) {
      logger.error('Create transaction error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Update transaction
  static async updateTransaction(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const {
        amount,
        description,
        notes,
        type,
        date,
        accountId,
        categoryId,
        currency,
      } = req.body;

      // Get existing transaction
      const existingTransaction = await prisma.transaction.findFirst({
        where: {
          id,
          userId: req.userId,
        },
        include: {
          account: true,
        },
      });

      if (!existingTransaction) {
        return res.status(404).json({ 
          success: false, 
          error: 'Transaction not found' 
        });
      }

      // Revert old balance change
      const oldBalanceChange = existingTransaction.type === 'INCOME' 
        ? -existingTransaction.amount.toNumber()
        : existingTransaction.amount.toNumber();

      await prisma.account.update({
        where: { id: existingTransaction.accountId },
        data: {
          balance: {
            increment: oldBalanceChange,
          },
        },
      });

      // Update transaction
      const transaction = await prisma.transaction.update({
        where: { id },
        data: {
          amount: parseFloat(amount),
          description,
          notes,
          type,
          date: new Date(date),
          accountId,
          categoryId,
          currency,
        },
        include: {
          category: true,
          account: true,
        },
      });

      // Apply new balance change
      const newBalanceChange = type === 'INCOME' ? parseFloat(amount) : -parseFloat(amount);
      await prisma.account.update({
        where: { id: accountId },
        data: {
          balance: {
            increment: newBalanceChange,
          },
        },
      });

      res.json({
        success: true,
        data: transaction,
        message: 'Transaction updated successfully',
      });

    } catch (error) {
      logger.error('Update transaction error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Delete transaction
  static async deleteTransaction(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const transaction = await prisma.transaction.findFirst({
        where: {
          id,
          userId: req.userId,
        },
      });

      if (!transaction) {
        return res.status(404).json({ 
          success: false, 
          error: 'Transaction not found' 
        });
      }

      // Revert balance change
      const balanceChange = transaction.type === 'INCOME' 
        ? -transaction.amount.toNumber()
        : transaction.amount.toNumber();

      await prisma.account.update({
        where: { id: transaction.accountId },
        data: {
          balance: {
            increment: balanceChange,
          },
        },
      });

      // Delete transaction
      await prisma.transaction.delete({
        where: { id },
      });

      res.json({
        success: true,
        message: 'Transaction deleted successfully',
      });

    } catch (error) {
      logger.error('Delete transaction error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Get analytics data
  static async getAnalytics(req: Request, res: Response) {
    try {
      const { period = '30d' } = req.query;
      
      let startDate: Date;
      const endDate = new Date();

      switch (period) {
        case '7d':
          startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
          break;
        case '90d':
          startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
          break;
        case '1y':
          startDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
          break;
        default:
          startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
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

      // Calculate totals
      const totalIncome = transactions
        .filter(t => t.type === 'INCOME')
        .reduce((sum, t) => sum + t.amount.toNumber(), 0);

      const totalExpenses = transactions
        .filter(t => t.type === 'EXPENSE')
        .reduce((sum, t) => sum + t.amount.toNumber(), 0);

      // Calculate category spending
      const categorySpending = transactions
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

      const topCategories = Object.values(categorySpending)
        .map((cat: any) => ({
          ...cat,
          percentage: (cat.amount / totalExpenses) * 100,
        }))
        .sort((a: any, b: any) => b.amount - a.amount)
        .slice(0, 10);

      res.json({
        success: true,
        data: {
          totalIncome,
          totalExpenses,
          netIncome: totalIncome - totalExpenses,
          transactionCount: transactions.length,
          averageTransaction: transactions.length > 0 ? (totalIncome + totalExpenses) / transactions.length : 0,
          topCategories,
        },
      });

    } catch (error) {
      logger.error('Get analytics error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Helper method to update budget spent amount
  private static async updateBudgetSpent(userId: string, categoryId: string, amount: number) {
    const now = new Date();
    
    // Find active budgets for this category
    const budgets = await prisma.budget.findMany({
      where: {
        userId,
        categoryId,
        isActive: true,
        startDate: { lte: now },
        endDate: { gte: now },
      },
    });

    // Update spent amount for each budget
    for (const budget of budgets) {
      await prisma.budget.update({
        where: { id: budget.id },
        data: {
          spent: {
            increment: amount,
          },
        },
      });

      // Check if budget alert should be triggered
      const updatedBudget = await prisma.budget.findUnique({
        where: { id: budget.id },
        include: { category: true },
      });

      if (updatedBudget && updatedBudget.alertEnabled) {
        const spentPercentage = (updatedBudget.spent.toNumber() / updatedBudget.amount.toNumber()) * 100;
        
        if (spentPercentage >= updatedBudget.alertThreshold.toNumber()) {
          await prisma.notification.create({
            data: {
              title: 'Budget Alert',
              message: `You've spent ${spentPercentage.toFixed(1)}% of your ${updatedBudget.name} budget`,
              type: 'BUDGET_ALERT',
              userId,
              relatedId: budget.id,
              relatedType: 'budget',
            },
          });
        }
      }
    }
  }
}