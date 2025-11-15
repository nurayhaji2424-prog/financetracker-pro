import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export class BudgetController {
  // Get all budgets for user
  static async getBudgets(req: Request, res: Response) {
    try {
      const budgets = await prisma.budget.findMany({
        where: {
          userId: req.userId,
        },
        include: {
          category: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      res.json({
        success: true,
        data: budgets,
      });

    } catch (error) {
      logger.error('Get budgets error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Create new budget
  static async createBudget(req: Request, res: Response) {
    try {
      const {
        name,
        amount,
        period,
        startDate,
        endDate,
        categoryId,
        alertEnabled = true,
        alertThreshold = 80,
        currency,
      } = req.body;

      // Calculate end date based on period if not provided
      let calculatedEndDate = endDate ? new Date(endDate) : null;
      if (!calculatedEndDate) {
        const start = new Date(startDate);
        switch (period) {
          case 'WEEKLY':
            calculatedEndDate = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
            break;
          case 'MONTHLY':
            calculatedEndDate = new Date(start.getFullYear(), start.getMonth() + 1, start.getDate());
            break;
          case 'QUARTERLY':
            calculatedEndDate = new Date(start.getFullYear(), start.getMonth() + 3, start.getDate());
            break;
          case 'YEARLY':
            calculatedEndDate = new Date(start.getFullYear() + 1, start.getMonth(), start.getDate());
            break;
          default:
            calculatedEndDate = new Date(start.getFullYear(), start.getMonth() + 1, start.getDate());
        }
      }

      const budget = await prisma.budget.create({
        data: {
          name,
          amount: parseFloat(amount),
          period,
          startDate: new Date(startDate),
          endDate: calculatedEndDate,
          categoryId,
          alertEnabled,
          alertThreshold: parseFloat(alertThreshold),
          currency: currency || 'USD',
          userId: req.userId,
        },
        include: {
          category: true,
        },
      });

      res.status(201).json({
        success: true,
        data: budget,
        message: 'Budget created successfully',
      });

    } catch (error) {
      logger.error('Create budget error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Update budget
  static async updateBudget(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const {
        name,
        amount,
        period,
        startDate,
        endDate,
        categoryId,
        alertEnabled,
        alertThreshold,
        isActive,
      } = req.body;

      const budget = await prisma.budget.findFirst({
        where: {
          id,
          userId: req.userId,
        },
      });

      if (!budget) {
        return res.status(404).json({ 
          success: false, 
          error: 'Budget not found' 
        });
      }

      const updatedBudget = await prisma.budget.update({
        where: { id },
        data: {
          name,
          amount: amount ? parseFloat(amount) : undefined,
          period,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
          categoryId,
          alertEnabled,
          alertThreshold: alertThreshold ? parseFloat(alertThreshold) : undefined,
          isActive,
        },
        include: {
          category: true,
        },
      });

      res.json({
        success: true,
        data: updatedBudget,
        message: 'Budget updated successfully',
      });

    } catch (error) {
      logger.error('Update budget error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Delete budget
  static async deleteBudget(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const budget = await prisma.budget.findFirst({
        where: {
          id,
          userId: req.userId,
        },
      });

      if (!budget) {
        return res.status(404).json({ 
          success: false, 
          error: 'Budget not found' 
        });
      }

      await prisma.budget.delete({
        where: { id },
      });

      res.json({
        success: true,
        message: 'Budget deleted successfully',
      });

    } catch (error) {
      logger.error('Delete budget error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Get budget performance
  static async getBudgetPerformance(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const budget = await prisma.budget.findFirst({
        where: {
          id,
          userId: req.userId,
        },
        include: {
          category: true,
        },
      });

      if (!budget) {
        return res.status(404).json({ 
          success: false, 
          error: 'Budget not found' 
        });
      }

      // Get transactions for this budget period and category
      const transactions = await prisma.transaction.findMany({
        where: {
          userId: req.userId,
          categoryId: budget.categoryId,
          type: 'EXPENSE',
          date: {
            gte: budget.startDate,
            lte: budget.endDate,
          },
        },
        orderBy: { date: 'desc' },
      });

      // Calculate daily spending for chart
      const dailySpending: { [key: string]: number } = {};
      transactions.forEach(transaction => {
        const date = transaction.date.toISOString().split('T')[0];
        dailySpending[date] = (dailySpending[date] || 0) + transaction.amount.toNumber();
      });

      const spent = budget.spent.toNumber();
      const amount = budget.amount.toNumber();
      const percentage = (spent / amount) * 100;
      const remaining = amount - spent;

      res.json({
        success: true,
        data: {
          budget,
          transactions,
          dailySpending,
          analytics: {
            spent,
            remaining,
            percentage,
            daysLeft: Math.ceil((budget.endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)),
            isOverBudget: spent > amount,
          },
        },
      });

    } catch (error) {
      logger.error('Get budget performance error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }
}