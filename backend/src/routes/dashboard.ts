import express from 'express';
import { authenticate as auth } from '../middleware/auth';
import { DashboardController } from '../controllers/dashboardController';

const router = express.Router();

/**
 * @swagger
 * /api/dashboard/stats:
 *   get:
 *     summary: Get dashboard statistics
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard stats retrieved successfully
 */
router.get('/stats', auth, DashboardController.getDashboardStats);

/**
 * @swagger
 * /api/dashboard/spending-overview:
 *   get:
 *     summary: Get spending overview for charts
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [3m, 6m, 1y]
 *           default: 6m
 *     responses:
 *       200:
 *         description: Spending overview data
 */
router.get('/spending-overview', auth, DashboardController.getSpendingOverview);

export default router;