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
 * /api/accounts:
 *   get:
 *     summary: Get all user accounts
 *     tags: [Accounts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of accounts
 */
router.get('/', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;

  const accounts = await prisma.account.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' }
  });

  // Calculate total balance
  const totalBalance = accounts.reduce((sum, account) => 
    sum + Number(account.balance), 0
  );

  res.json({ accounts, totalBalance });
}));

/**
 * @swagger
 * /api/accounts:
 *   post:
 *     summary: Create a new account
 *     tags: [Accounts]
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
 *               - type
 *             properties:
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [CHECKING, SAVINGS, CREDIT_CARD, INVESTMENT, CASH, OTHER]
 *               balance:
 *                 type: number
 *                 default: 0
 *               currency:
 *                 type: string
 *                 default: USD
 *     responses:
 *       201:
 *         description: Account created successfully
 */
router.post('/', validate(schemas.createAccount), asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const accountData = { ...req.body, userId };

  const account = await prisma.account.create({
    data: accountData
  });

  res.status(201).json({
    message: 'Account created successfully',
    account
  });
}));

/**
 * @swagger
 * /api/accounts/{id}:
 *   get:
 *     summary: Get account details with recent transactions
 *     tags: [Accounts]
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
 *         description: Account details
 *       404:
 *         description: Account not found
 */
router.get('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const account = await prisma.account.findFirst({
    where: { id, userId },
    include: {
      transactions: {
        take: 10,
        orderBy: { date: 'desc' },
        include: {
          category: {
            select: { id: true, name: true, color: true, icon: true }
          }
        }
      }
    }
  });

  if (!account) {
    return res.status(404).json({ error: 'Account not found' });
  }

  res.json({ account });
}));

/**
 * @swagger
 * /api/accounts/{id}:
 *   put:
 *     summary: Update account details
 *     tags: [Accounts]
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
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [CHECKING, SAVINGS, CREDIT_CARD, INVESTMENT, CASH, OTHER]
 *               balance:
 *                 type: number
 *               currency:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Account updated successfully
 *       404:
 *         description: Account not found
 */
router.put('/:id', validate(schemas.updateAccount), asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const existingAccount = await prisma.account.findFirst({
    where: { id, userId }
  });

  if (!existingAccount) {
    return res.status(404).json({ error: 'Account not found' });
  }

  const account = await prisma.account.update({
    where: { id },
    data: req.body
  });

  res.json({
    message: 'Account updated successfully',
    account
  });
}));

/**
 * @swagger
 * /api/accounts/{id}:
 *   delete:
 *     summary: Delete an account
 *     tags: [Accounts]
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
 *         description: Account deleted successfully
 *       404:
 *         description: Account not found
 *       400:
 *         description: Cannot delete account with transactions
 */
router.delete('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const account = await prisma.account.findFirst({
    where: { id, userId },
    include: {
      transactions: { take: 1 }
    }
  });

  if (!account) {
    return res.status(404).json({ error: 'Account not found' });
  }

  if (account.transactions.length > 0) {
    return res.status(400).json({ 
      error: 'Cannot delete account with transactions. Please delete all transactions first.' 
    });
  }

  await prisma.account.delete({
    where: { id }
  });

  res.json({ message: 'Account deleted successfully' });
}));

export default router;