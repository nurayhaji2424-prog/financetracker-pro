import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate, schemas } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';

const router = express.Router();
const prisma = new PrismaClient();

// Apply authentication to all routes
router.use(authenticate);

/**
 * @swagger
 * /api/budgets:
 *   get:
 *     summary: Get all user budgets
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: active
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: List of budgets
 */
router.get('/', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { active } = req.query;

  const where: any = { userId };
  if (active !== undefined) {
    where.isActive = active === 'true';
  }

  const budgets = await prisma.budget.findMany({
    where,
    include: {
      category: {
        select: { id: true, name: true, color: true, icon: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  // Calculate budget progress and status
  const budgetsWithProgress = budgets.map(budget => {
    const spent = Number(budget.spent);
    const amount = Number(budget.amount);
    const percentage = amount > 0 ? (spent / amount) * 100 : 0;
    
    let status = 'on_track';
    if (percentage >= 100) status = 'exceeded';
    else if (percentage >= Number(budget.alertThreshold)) status = 'warning';

    return {
      ...budget,
      spent,
      amount,
      percentage: Math.round(percentage * 10) / 10,
      remaining: Math.max(0, amount - spent),
      status
    };
  });

  res.json({ budgets: budgetsWithProgress });
}));

/**
 * @swagger
 * /api/budgets:
 *   post:
 *     summary: Create a new budget
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - amount
 *               - period
 *               - startDate
 *               - endDate
 *               - categoryId
 *             properties:
 *               name:
 *                 type: string
 *               amount:
 *                 type: number
 *                 minimum: 0.01
 *               period:
 *                 type: string
 *                 enum: [WEEKLY, MONTHLY, QUARTERLY, YEARLY]
 *               startDate:
 *                 type: string
 *                 format: date
 *               endDate:
 *                 type: string
 *                 format: date
 *               categoryId:
 *                 type: string
 *               currency:
 *                 type: string
 *                 default: USD
 *               alertEnabled:
 *                 type: boolean
 *                 default: true
 *               alertThreshold:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *                 default: 80
 *     responses:
 *       201:
 *         description: Budget created successfully
 */
router.post('/', validate(schemas.createBudget), asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const budgetData = { ...req.body, userId };

  // Verify category exists and belongs to user
  const category = await prisma.category.findFirst({
    where: {
      id: budgetData.categoryId,
      OR: [{ userId }, { isDefault: true }]
    }
  });

  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }

  if (category.type !== 'EXPENSE') {
    return res.status(400).json({ error: 'Budgets can only be created for expense categories' });
  }

  // Calculate initial spent amount based on existing transactions
  const existingTransactions = await prisma.transaction.aggregate({
    where: {
      userId,
      categoryId: budgetData.categoryId,
      type: 'EXPENSE',
      date: {
        gte: new Date(budgetData.startDate),
        lte: new Date(budgetData.endDate)
      }
    },
    _sum: { amount: true }
  });

  const initialSpent = Number(existingTransactions._sum.amount || 0);

  const budget = await prisma.budget.create({
    data: {
      ...budgetData,
      spent: initialSpent
    },
    include: {
      category: {
        select: { id: true, name: true, color: true, icon: true }
      }
    }
  });

  res.status(201).json({
    message: 'Budget created successfully',
    budget
  });
}));

/**
 * @swagger
 * /api/budgets/{id}:
 *   get:
 *     summary: Get budget details with spending breakdown
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Budget details
 *       404:
 *         description: Budget not found
 */
router.get('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const budget = await prisma.budget.findFirst({
    where: { id, userId },
    include: {
      category: {
        select: { id: true, name: true, color: true, icon: true }
      }
    }
  });

  if (!budget) {
    return res.status(404).json({ error: 'Budget not found' });
  }

  // Get recent transactions for this budget
  const recentTransactions = await prisma.transaction.findMany({
    where: {
      userId,
      categoryId: budget.categoryId,
      type: 'EXPENSE',
      date: {
        gte: budget.startDate,
        lte: budget.endDate
      }
    },
    orderBy: { date: 'desc' },
    take: 10,
    select: {
      id: true,
      amount: true,
      description: true,
      date: true
    }
  });

  // Calculate daily spending rate
  const daysInPeriod = Math.ceil(
    (budget.endDate.getTime() - budget.startDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  const daysPassed = Math.ceil(
    (new Date().getTime() - budget.startDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  const dailyBudget = Number(budget.amount) / daysInPeriod;
  const expectedSpent = dailyBudget * Math.min(daysPassed, daysInPeriod);

  const budgetWithDetails = {
    ...budget,
    amount: Number(budget.amount),
    spent: Number(budget.spent),
    percentage: Number(budget.amount) > 0 ? (Number(budget.spent) / Number(budget.amount)) * 100 : 0,
    remaining: Math.max(0, Number(budget.amount) - Number(budget.spent)),
    dailyBudget: Math.round(dailyBudget * 100) / 100,
    expectedSpent: Math.round(expectedSpent * 100) / 100,
    onTrack: Number(budget.spent) <= expectedSpent,
    recentTransactions
  };

  res.json({ budget: budgetWithDetails });
}));

/**
 * @swagger
 * /api/budgets/{id}:
 *   put:
 *     summary: Update a budget
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Budget updated successfully
 *       404:
 *         description: Budget not found
 */
router.put('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const existingBudget = await prisma.budget.findFirst({
    where: { id, userId }
  });

  if (!existingBudget) {
    return res.status(404).json({ error: 'Budget not found' });
  }

  const budget = await prisma.budget.update({
    where: { id },
    data: req.body,
    include: {
      category: {
        select: { id: true, name: true, color: true, icon: true }
      }
    }
  });

  res.json({
    message: 'Budget updated successfully',
    budget
  });
}));

/**
 * @swagger
 * /api/budgets/{id}:
 *   delete:
 *     summary: Delete a budget
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Budget deleted successfully
 *       404:
 *         description: Budget not found
 */
router.delete('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const budget = await prisma.budget.findFirst({
    where: { id, userId }
  });

  if (!budget) {
    return res.status(404).json({ error: 'Budget not found' });
  }

  await prisma.budget.delete({
    where: { id }
  });

  res.json({ message: 'Budget deleted successfully' });
}));

export default router;