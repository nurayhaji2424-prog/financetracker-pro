import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

export const validate = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      return res.status(400).json({
        error: 'Validation failed',
        details: errors
      });
    }

    req.body = value;
    next();
  };
};

export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      return res.status(400).json({
        error: 'Query validation failed',
        details: errors
      });
    }

    req.query = value;
    next();
  };
};

// Common validation schemas
export const schemas = {
  // Auth schemas
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    firstName: Joi.string().min(2).max(50).required(),
    lastName: Joi.string().min(2).max(50).required(),
    currency: Joi.string().length(3).default('USD')
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  forgotPassword: Joi.object({
    email: Joi.string().email().required()
  }),

  resetPassword: Joi.object({
    token: Joi.string().required(),
    password: Joi.string().min(8).required()
  }),

  // Transaction schemas
  createTransaction: Joi.object({
    amount: Joi.number().positive().required(),
    description: Joi.string().max(255),
    notes: Joi.string().max(1000),
    type: Joi.string().valid('INCOME', 'EXPENSE').required(),
    date: Joi.date().required(),
    accountId: Joi.string().required(),
    categoryId: Joi.string().required(),
    currency: Joi.string().length(3).default('USD')
  }),

  updateTransaction: Joi.object({
    amount: Joi.number().positive(),
    description: Joi.string().max(255).allow(''),
    notes: Joi.string().max(1000).allow(''),
    type: Joi.string().valid('INCOME', 'EXPENSE'),
    date: Joi.date(),
    accountId: Joi.string(),
    categoryId: Joi.string(),
    currency: Joi.string().length(3)
  }),

  // Account schemas
  createAccount: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    type: Joi.string().valid('CHECKING', 'SAVINGS', 'CREDIT_CARD', 'INVESTMENT', 'CASH', 'OTHER').required(),
    balance: Joi.number().default(0),
    currency: Joi.string().length(3).default('USD')
  }),

  updateAccount: Joi.object({
    name: Joi.string().min(2).max(100),
    type: Joi.string().valid('CHECKING', 'SAVINGS', 'CREDIT_CARD', 'INVESTMENT', 'CASH', 'OTHER'),
    balance: Joi.number(),
    currency: Joi.string().length(3),
    isActive: Joi.boolean()
  }),

  // Budget schemas
  createBudget: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    amount: Joi.number().positive().required(),
    period: Joi.string().valid('WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY').required(),
    startDate: Joi.date().required(),
    endDate: Joi.date().min(Joi.ref('startDate')).required(),
    categoryId: Joi.string().required(),
    currency: Joi.string().length(3).default('USD'),
    alertEnabled: Joi.boolean().default(true),
    alertThreshold: Joi.number().min(0).max(100).default(80)
  }),

  // Category schemas
  createCategory: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    color: Joi.string().pattern(/^#[0-9A-F]{6}$/i).default('#3B82F6'),
    icon: Joi.string().max(10).default('📊'),
    type: Joi.string().valid('INCOME', 'EXPENSE').required(),
    parentId: Joi.string().allow(null)
  }),

  // Query schemas
  transactionQuery: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    type: Joi.string().valid('INCOME', 'EXPENSE'),
    categoryId: Joi.string(),
    accountId: Joi.string(),
    startDate: Joi.date(),
    endDate: Joi.date().min(Joi.ref('startDate')),
    search: Joi.string().max(255)
  })
};