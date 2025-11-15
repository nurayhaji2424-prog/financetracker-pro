import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { sendEmail } from '../utils/email';
import { logger } from '../utils/logger';
import crypto from 'crypto';

const prisma = new PrismaClient();

export class AuthController {
  // Register new user
  static async register(req: Request, res: Response) {
    try {
      const { email, password, firstName, lastName, currency = 'USD' } = req.body;

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { email }
      });

      if (existingUser) {
        return res.status(400).json({ 
          success: false, 
          error: 'User with this email already exists' 
        });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Create user
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          currency,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          currency: true,
          avatar: true,
          timezone: true,
          language: true,
          darkMode: true,
          emailVerified: true,
          createdAt: true,
          updatedAt: true,
        }
      });

      // Create default categories
      await AuthController.createDefaultCategories(user.id);

      // Create default account
      await prisma.account.create({
        data: {
          name: 'Main Account',
          type: 'CHECKING',
          currency,
          userId: user.id,
        }
      });

      // Generate JWT
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET!,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      res.status(201).json({
        success: true,
        data: { user, token },
        message: 'User registered successfully'
      });

    } catch (error) {
      logger.error('Registration error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Login user
  static async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;

      // Find user
      const user = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          password: true,
          firstName: true,
          lastName: true,
          role: true,
          currency: true,
          avatar: true,
          timezone: true,
          language: true,
          darkMode: true,
          emailVerified: true,
          createdAt: true,
          updatedAt: true,
        }
      });

      if (!user || !user.password) {
        return res.status(401).json({ 
          success: false, 
          error: 'Invalid credentials' 
        });
      }

      // Check password
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ 
          success: false, 
          error: 'Invalid credentials' 
        });
      }

      // Remove password from user object
      const { password: _, ...userWithoutPassword } = user;

      // Generate JWT
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET!,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      res.json({
        success: true,
        data: { user: userWithoutPassword, token }
      });

    } catch (error) {
      logger.error('Login error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Get current user profile
  static async getProfile(req: Request, res: Response) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.userId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          currency: true,
          avatar: true,
          timezone: true,
          language: true,
          darkMode: true,
          emailVerified: true,
          createdAt: true,
          updatedAt: true,
        }
      });

      if (!user) {
        return res.status(404).json({ 
          success: false, 
          error: 'User not found' 
        });
      }

      res.json({
        success: true,
        data: user
      });

    } catch (error) {
      logger.error('Get profile error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Update user profile
  static async updateProfile(req: Request, res: Response) {
    try {
      const { firstName, lastName, currency, timezone, language, darkMode } = req.body;

      const user = await prisma.user.update({
        where: { id: req.userId },
        data: {
          firstName,
          lastName,
          currency,
          timezone,
          language,
          darkMode,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          currency: true,
          avatar: true,
          timezone: true,
          language: true,
          darkMode: true,
          emailVerified: true,
          createdAt: true,
          updatedAt: true,
        }
      });

      res.json({
        success: true,
        data: user,
        message: 'Profile updated successfully'
      });

    } catch (error) {
      logger.error('Update profile error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Forgot password
  static async forgotPassword(req: Request, res: Response) {
    try {
      const { email } = req.body;

      const user = await prisma.user.findUnique({
        where: { email }
      });

      if (!user) {
        // Don't reveal if email exists
        return res.json({
          success: true,
          message: 'If the email exists, a reset link has been sent'
        });
      }

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetToken,
          resetExpires,
        }
      });

      // Send email
      const resetUrl = `${process.env.FRONTEND_URL}/auth/reset-password?token=${resetToken}`;
      await sendEmail({
        to: user.email,
        subject: 'Password Reset Request',
        template: 'password-reset',
        data: {
          name: user.firstName,
          resetUrl,
          expiryTime: '10 minutes'
        }
      });

      res.json({
        success: true,
        message: 'Password reset link sent to your email'
      });

    } catch (error) {
      logger.error('Forgot password error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Reset password
  static async resetPassword(req: Request, res: Response) {
    try {
      const { token, password } = req.body;

      const user = await prisma.user.findFirst({
        where: {
          resetToken: token,
          resetExpires: {
            gt: new Date()
          }
        }
      });

      if (!user) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid or expired reset token' 
        });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Update user
      await prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          resetToken: null,
          resetExpires: null,
        }
      });

      res.json({
        success: true,
        message: 'Password reset successfully'
      });

    } catch (error) {
      logger.error('Reset password error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  // Create default categories for new users
  private static async createDefaultCategories(userId: string) {
    const defaultCategories = [
      // Expense categories
      { name: 'Food & Dining', type: 'EXPENSE', color: '#FF6B6B', icon: '🍕' },
      { name: 'Transportation', type: 'EXPENSE', color: '#4ECDC4', icon: '🚗' },
      { name: 'Shopping', type: 'EXPENSE', color: '#45B7D1', icon: '🛒' },
      { name: 'Entertainment', type: 'EXPENSE', color: '#F7DC6F', icon: '🎬' },
      { name: 'Bills & Utilities', type: 'EXPENSE', color: '#BB8FCE', icon: '⚡' },
      { name: 'Healthcare', type: 'EXPENSE', color: '#85C1E9', icon: '🏥' },
      { name: 'Education', type: 'EXPENSE', color: '#F8C471', icon: '📚' },
      { name: 'Travel', type: 'EXPENSE', color: '#82E0AA', icon: '✈️' },
      
      // Income categories
      { name: 'Salary', type: 'INCOME', color: '#58D68D', icon: '💰' },
      { name: 'Freelance', type: 'INCOME', color: '#5DADE2', icon: '💼' },
      { name: 'Investment', type: 'INCOME', color: '#F4D03F', icon: '📈' },
      { name: 'Other Income', type: 'INCOME', color: '#AED6F1', icon: '💵' },
    ];

    await prisma.category.createMany({
      data: defaultCategories.map(cat => ({
        ...cat,
        userId,
        isDefault: true,
      }))
    });
  }
}