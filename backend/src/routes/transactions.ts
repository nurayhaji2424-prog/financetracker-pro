import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate, validateQuery, schemas } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';

const router = express.Router();
const prisma = new PrismaClient();

// Apply authentication to all routes
router.use(authenticate);

/**
 * @swagger
 * /api/transactions:
 *   get:
 *     summary: Get user transactions with filtering and pagination
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [INCOME, EXPENSE]
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: string
 *       - in: query
 *         name: accountId
 *         schema:
 *           type: string
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of transactions
 */
router.get('/', validateQuery(schemas.transactionQuery), asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { page, limit, type, categoryId, accountId, startDate, endDate, search } = req.query as any;

  const skip = (page - 1) * limit;

  // Build where clause
  const where: any = { userId };

  if (type) where.type = type;
  if (categoryId) where.categoryId = categoryId;
  if (accountId) where.accountId = accountId;
  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate);
    if (endDate) where.date.lte = new Date(endDate);
  }
  if (search) {
    where.OR = [
      { description: { contains: search, mode: 'insensitive' } },
      { notes: { contains: search, mode: 'insensitive' } }
    ];
  }

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: {
        category: {
          select: { id: true, name: true, color: true, icon: true }
        },
        account: {
          select: { id: true, name: true, type: true }
        }
      },
      orderBy: { date: 'desc' },
      skip,
      take: limit
    }),
    prisma.transaction.count({ where })
  ]);

  res.json({
    transactions,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
}));

/**
 * @swagger
 * /api/transactions:
 *   post:
 *     summary: Create a new transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *               - type
 *               - date
 *               - accountId
 *               - categoryId
 *             properties:
 *               amount:
 *                 type: number
 *                 minimum: 0.01
 *               description:
 *                 type: string
 *               notes:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [INCOME, EXPENSE]
 *               date:
 *                 type: string
 *                 format: date-time
 *               accountId:
 *                 type: string
 *               categoryId:
 *                 type: string
 *               currency:
 *                 type: string
 *                 default: USD
 *     responses:
 *       201:
 *         description: Transaction created successfully
 */
router.post('/', validate(schemas.createTransaction), asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const transactionData = { ...req.body, userId };

  // Verify account belongs to user
  const account = await prisma.account.findFirst({
    where: { id: transactionData.accountId, userId }
  });

  if (!account) {
    return res.status(404).json({ error: 'Account not found' });
  }

  // Verify category belongs to user or is default
  const category = await prisma.category.findFirst({
    where: {
      id: transactionData.categoryId,
      OR: [{ userId }, { isDefault: true }]
    }
  });

  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }

  // Create transaction and update account balance
  const transaction = await prisma.$transaction(async (tx) => {
    // Create the transaction
    const newTransaction = await tx.transaction.create({
      data: transactionData,
      include: {
        category: {
          select: { id: true, name: true, color: true, icon: true }
        },
        account: {
          select: { id: true, name: true, type: true }
        }
      }
    });

    // Update account balance
    const balanceChange = transactionData.type === 'INCOME' 
      ? transactionData.amount 
      : -transactionData.amount;

    await tx.account.update({
      where: { id: transactionData.accountId },
      data: {
        balance: {
          increment: balanceChange
        }
      }
    });

    // Check budget alerts
    if (transactionData.type === 'EXPENSE') {
      const budgets = await tx.budget.findMany({
        where: {
          userId,
          categoryId: transactionData.categoryId,
          isActive: true,
          startDate: { lte: new Date(transactionData.date) },
          endDate: { gte: new Date(transactionData.date) }
        }
      });

      for (const budget of budgets) {
        const newSpent = Number(budget.spent) + Number(transactionData.amount);
        const percentage = (newSpent / Number(budget.amount)) * 100;

        await tx.budget.update({
          where: { id: budget.id },
          data: { spent: newSpent }
        });

        // Create budget alert notification
        if (percentage >= Number(budget.alertThreshold) && budget.alertEnabled) {
          await tx.notification.create({
            data: {
              userId,
              title: 'Budget Alert',
              message: `You've spent ${percentage.toFixed(1)}% of your "${budget.name}" budget`,
              type: 'BUDGET_ALERT',
              relatedId: budget.id,
              relatedType: 'budget'
            }
          });
        }
      }
    }

    return newTransaction;
  });

  res.status(201).json({ message: 'Transaction created successfully', transaction });
}));

/**
 * @swagger
 * /api/transactions/{id}:
 *   get:
 *     summary: Get a specific transaction
 *     tags: [Transactions]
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
 *         description: Transaction details
 *       404:
 *         description: Transaction not found
 */
router.get('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
    include: {
      category: {
        select: { id: true, name: true, color: true, icon: true }
      },
      account: {
        select: { id: true, name: true, type: true }
      }
    }
  });

  if (!transaction) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  res.json({ transaction });
}));

/**
 * @swagger
 * /api/transactions/{id}:
 *   put:
 *     summary: Update a transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount:
 *                 type: number
 *                 minimum: 0.01
 *               description:
 *                 type: string
 *               notes:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [INCOME, EXPENSE]
 *               date:
 *                 type: string
 *                 format: date-time
 *               accountId:
 *                 type: string
 *               categoryId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Transaction updated successfully
 *       404:
 *         description: Transaction not found
 */
router.put('/:id', validate(schemas.updateTransaction), asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id } = req.params;

  // Find existing transaction
  const existingTransaction = await prisma.transaction.findFirst({
    where: { id, userId }
  });

  if (!existingTransaction) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  // Verify new account and category if provided
  if (req.body.accountId) {
    const account = await prisma.account.findFirst({
      where: { id: req.body.accountId, userId }
    });
    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }
  }

  if (req.body.categoryId) {
    const category = await prisma.category.findFirst({
      where: {
        id: req.body.categoryId,
        OR: [{ userId }, { isDefault: true }]
      }
    });
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
  }

  // Update transaction and account balances
  const transaction = await prisma.$transaction(async (tx) => {
    // Reverse old balance change
    const oldBalanceChange = existingTransaction.type === 'INCOME' 
      ? -Number(existingTransaction.amount)
      : Number(existingTransaction.amount);

    await tx.account.update({
      where: { id: existingTransaction.accountId },
      data: {
        balance: {
          increment: oldBalanceChange
        }
      }
    });

    // Update transaction
    const updatedTransaction = await tx.transaction.update({
      where: { id },
      data: req.body,
      include: {
        category: {
          select: { id: true, name: true, color: true, icon: true }
        },
        account: {
          select: { id: true, name: true, type: true }
        }
      }
    });

    // Apply new balance change
    const newBalanceChange = updatedTransaction.type === 'INCOME' 
      ? Number(updatedTransaction.amount)
      : -Number(updatedTransaction.amount);

    await tx.account.update({
      where: { id: updatedTransaction.accountId },
      data: {
        balance: {
          increment: newBalanceChange
        }
      }
    });

    return updatedTransaction;
  });

  res.json({ message: 'Transaction updated successfully', transaction });
}));

/**
 * @swagger
 * /api/transactions/{id}:
 *   delete:
 *     summary: Delete a transaction
 *     tags: [Transactions]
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
 *         description: Transaction deleted successfully
 *       404:
 *         description: Transaction not found
 */
router.delete('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const existingTransaction = await prisma.transaction.findFirst({
    where: { id, userId }
  });

  if (!existingTransaction) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  // Delete transaction and update account balance
  await prisma.$transaction(async (tx) => {
    // Reverse balance change
    const balanceChange = existingTransaction.type === 'INCOME' 
      ? -Number(existingTransaction.amount)
      : Number(existingTransaction.amount);

    await tx.account.update({
      where: { id: existingTransaction.accountId },
      data: {
        balance: {
          increment: balanceChange
        }
      }
    });

    // Delete transaction
    await tx.transaction.delete({
      where: { id }
    });
  });

  res.json({ message: 'Transaction deleted successfully' });
}));

/**
 * @swagger
 * /api/transactions/analytics/summary:
 *   get:
 *     summary: Get transaction analytics summary
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Analytics summary
 */
router.get('/analytics/summary', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { startDate, endDate } = req.query;

  const where: any = { userId };
  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate as string);
    if (endDate) where.date.lte = new Date(endDate as string);
  }

  const [
    totalIncome,
    totalExpenses,
    transactionCount,
    categoryBreakdown
  ] = await Promise.all([
    // Total income
    prisma.transaction.aggregate({
      where: { ...where, type: 'INCOME' },
      _sum: { amount: true }
    }),
    // Total expenses
    prisma.transaction.aggregate({
      where: { ...where, type: 'EXPENSE' },
      _sum: { amount: true }
    }),
    // Transaction count
    prisma.transaction.count({ where }),
    // Category breakdown
    prisma.transaction.groupBy({
      by: ['categoryId', 'type'],
      where,
      _sum: { amount: true },
      _count: { id: true }
    })
  ]);

  // Get category details for breakdown
  const categoryIds = [...new Set(categoryBreakdown.map(item => item.categoryId))];
  const categories = await prisma.category.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true, name: true, color: true, icon: true, type: true }
  });

  const categoryMap = new Map(categories.map(cat => [cat.id, cat]));

  const enrichedBreakdown = categoryBreakdown.map(item => ({
    ...item,
    category: categoryMap.get(item.categoryId),
    amount: Number(item._sum.amount || 0)
  }));

  res.json({
    summary: {
      totalIncome: Number(totalIncome._sum.amount || 0),
      totalExpenses: Number(totalExpenses._sum.amount || 0),
      netIncome: Number(totalIncome._sum.amount || 0) - Number(totalExpenses._sum.amount || 0),
      transactionCount
    },
    categoryBreakdown: enrichedBreakdown
  });
}));

export default router;