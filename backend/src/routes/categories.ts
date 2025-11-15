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
 * /api/categories:
 *   get:
 *     summary: Get all categories (user's + default)
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [INCOME, EXPENSE]
 *     responses:
 *       200:
 *         description: List of categories
 */
router.get('/', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { type } = req.query;

  const where: any = {
    OR: [
      { userId },
      { isDefault: true }
    ]
  };

  if (type) {
    where.type = type;
  }

  const categories = await prisma.category.findMany({
    where,
    include: {
      children: true,
      _count: {
        select: { transactions: true }
      }
    },
    orderBy: [
      { isDefault: 'desc' },
      { name: 'asc' }
    ]
  });

  res.json({ categories });
}));

/**
 * @swagger
 * /api/categories:
 *   post:
 *     summary: Create a new category
 *     tags: [Categories]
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
 *               color:
 *                 type: string
 *                 pattern: "^#[0-9A-F]{6}$"
 *               icon:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [INCOME, EXPENSE]
 *               parentId:
 *                 type: string
 *                 nullable: true
 *     responses:
 *       201:
 *         description: Category created successfully
 */
router.post('/', validate(schemas.createCategory), asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const categoryData = { ...req.body, userId, isDefault: false };

  // Verify parent category if provided
  if (categoryData.parentId) {
    const parentCategory = await prisma.category.findFirst({
      where: {
        id: categoryData.parentId,
        OR: [{ userId }, { isDefault: true }]
      }
    });

    if (!parentCategory) {
      return res.status(404).json({ error: 'Parent category not found' });
    }

    if (parentCategory.type !== categoryData.type) {
      return res.status(400).json({ error: 'Parent category must be the same type' });
    }
  }

  const category = await prisma.category.create({
    data: categoryData,
    include: {
      children: true,
      _count: {
        select: { transactions: true }
      }
    }
  });

  res.status(201).json({
    message: 'Category created successfully',
    category
  });
}));

/**
 * @swagger
 * /api/categories/{id}:
 *   put:
 *     summary: Update a category
 *     tags: [Categories]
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
 *               color:
 *                 type: string
 *                 pattern: "^#[0-9A-F]{6}$"
 *               icon:
 *                 type: string
 *     responses:
 *       200:
 *         description: Category updated successfully
 *       404:
 *         description: Category not found
 *       403:
 *         description: Cannot edit default categories
 */
router.put('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const category = await prisma.category.findFirst({
    where: { id, userId }
  });

  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }

  if (category.isDefault) {
    return res.status(403).json({ error: 'Cannot edit default categories' });
  }

  const updatedCategory = await prisma.category.update({
    where: { id },
    data: req.body,
    include: {
      children: true,
      _count: {
        select: { transactions: true }
      }
    }
  });

  res.json({
    message: 'Category updated successfully',
    category: updatedCategory
  });
}));

/**
 * @swagger
 * /api/categories/{id}:
 *   delete:
 *     summary: Delete a category
 *     tags: [Categories]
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
 *         description: Category deleted successfully
 *       404:
 *         description: Category not found
 *       400:
 *         description: Cannot delete category with transactions
 *       403:
 *         description: Cannot delete default categories
 */
router.delete('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const category = await prisma.category.findFirst({
    where: { id, userId },
    include: {
      transactions: { take: 1 },
      children: { take: 1 }
    }
  });

  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }

  if (category.isDefault) {
    return res.status(403).json({ error: 'Cannot delete default categories' });
  }

  if (category.transactions.length > 0) {
    return res.status(400).json({ 
      error: 'Cannot delete category with transactions' 
    });
  }

  if (category.children.length > 0) {
    return res.status(400).json({ 
      error: 'Cannot delete category with subcategories' 
    });
  }

  await prisma.category.delete({
    where: { id }
  });

  res.json({ message: 'Category deleted successfully' });
}));

export default router;