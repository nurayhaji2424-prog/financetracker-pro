import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create demo user
  const hashedPassword = await bcrypt.hash('password123', 12);
  
  const user = await prisma.user.upsert({
    where: { email: 'demo@financetracker.com' },
    update: {},
    create: {
      email: 'demo@financetracker.com',
      password: hashedPassword,
      firstName: 'Demo',
      lastName: 'User',
      currency: 'USD',
      emailVerified: true,
    },
  });

  console.log('✅ Created demo user:', user.email);

  // Create accounts
  const accounts = await Promise.all([
    prisma.account.upsert({
      where: { id: 'main-account' },
      update: {},
      create: {
        id: 'main-account',
        name: 'Main Checking',
        type: 'CHECKING',
        balance: 5250.75,
        currency: 'USD',
        userId: user.id,
      },
    }),
    prisma.account.upsert({
      where: { id: 'savings-account' },
      update: {},
      create: {
        id: 'savings-account',
        name: 'Emergency Savings',
        type: 'SAVINGS',
        balance: 12000.00,
        currency: 'USD',
        userId: user.id,
      },
    }),
    prisma.account.upsert({
      where: { id: 'credit-card' },
      update: {},
      create: {
        id: 'credit-card',
        name: 'Credit Card',
        type: 'CREDIT_CARD',
        balance: -1245.30,
        currency: 'USD',
        userId: user.id,
      },
    }),
  ]);

  console.log('✅ Created accounts');

  // Create categories
  const categories = await Promise.all([
    // Income categories
    prisma.category.upsert({
      where: { id: 'salary' },
      update: {},
      create: {
        id: 'salary',
        name: 'Salary',
        type: 'INCOME',
        icon: '💰',
        color: '#10B981',
        isDefault: true,
        userId: user.id,
      },
    }),
    prisma.category.upsert({
      where: { id: 'freelance' },
      update: {},
      create: {
        id: 'freelance',
        name: 'Freelance',
        type: 'INCOME',
        icon: '💼',
        color: '#059669',
        isDefault: true,
        userId: user.id,
      },
    }),
    // Expense categories
    prisma.category.upsert({
      where: { id: 'food' },
      update: {},
      create: {
        id: 'food',
        name: 'Food & Dining',
        type: 'EXPENSE',
        icon: '🍕',
        color: '#FF6B6B',
        isDefault: true,
        userId: user.id,
      },
    }),
    prisma.category.upsert({
      where: { id: 'transport' },
      update: {},
      create: {
        id: 'transport',
        name: 'Transportation',
        type: 'EXPENSE',
        icon: '🚗',
        color: '#4ECDC4',
        isDefault: true,
        userId: user.id,
      },
    }),
    prisma.category.upsert({
      where: { id: 'shopping' },
      update: {},
      create: {
        id: 'shopping',
        name: 'Shopping',
        type: 'EXPENSE',
        icon: '🛒',
        color: '#45B7D1',
        isDefault: true,
        userId: user.id,
      },
    }),
    prisma.category.upsert({
      where: { id: 'entertainment' },
      update: {},
      create: {
        id: 'entertainment',
        name: 'Entertainment',
        type: 'EXPENSE',
        icon: '🎬',
        color: '#F7DC6F',
        isDefault: true,
        userId: user.id,
      },
    }),
    prisma.category.upsert({
      where: { id: 'utilities' },
      update: {},
      create: {
        id: 'utilities',
        name: 'Bills & Utilities',
        type: 'EXPENSE',
        icon: '⚡',
        color: '#BB8FCE',
        isDefault: true,
        userId: user.id,
      },
    }),
  ]);

  console.log('✅ Created categories');

  // Create sample transactions
  const now = new Date();
  const transactions = [];

  // Recent transactions
  const recentTransactions = [
    { amount: 4500, type: 'INCOME', categoryId: 'salary', accountId: 'main-account', description: 'Monthly Salary', date: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000) },
    { amount: 45.80, type: 'EXPENSE', categoryId: 'food', accountId: 'main-account', description: 'Grocery Shopping', date: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000) },
    { amount: 12.50, type: 'EXPENSE', categoryId: 'transport', accountId: 'main-account', description: 'Gas Station', date: new Date() },
    { amount: 89.99, type: 'EXPENSE', categoryId: 'shopping', accountId: 'credit-card', description: 'Online Shopping', date: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000) },
    { amount: 25.00, type: 'EXPENSE', categoryId: 'entertainment', accountId: 'main-account', description: 'Movie Tickets', date: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000) },
  ];

  // Generate transactions for the past 6 months
  for (let month = 0; month < 6; month++) {
    for (let day = 1; day <= 30; day++) {
      const date = new Date(now.getFullYear(), now.getMonth() - month, day);
      
      if (Math.random() > 0.7) { // 30% chance of transaction each day
        const isIncome = Math.random() > 0.8; // 20% chance of income
        
        if (isIncome) {
          transactions.push({
            amount: Math.floor(Math.random() * 2000) + 500, // $500-$2500
            type: 'INCOME',
            categoryId: Math.random() > 0.5 ? 'salary' : 'freelance',
            accountId: 'main-account',
            description: Math.random() > 0.5 ? 'Monthly Salary' : 'Freelance Project',
            date,
          });
        } else {
          const expenseCategories = ['food', 'transport', 'shopping', 'entertainment', 'utilities'];
          const categoryId = expenseCategories[Math.floor(Math.random() * expenseCategories.length)];
          
          let amount;
          let description;
          
          switch (categoryId) {
            case 'food':
              amount = Math.floor(Math.random() * 100) + 10; // $10-$110
              description = ['Grocery Store', 'Restaurant', 'Coffee Shop'][Math.floor(Math.random() * 3)];
              break;
            case 'transport':
              amount = Math.floor(Math.random() * 80) + 20; // $20-$100
              description = ['Gas Station', 'Public Transit', 'Parking'][Math.floor(Math.random() * 3)];
              break;
            case 'shopping':
              amount = Math.floor(Math.random() * 200) + 50; // $50-$250
              description = ['Online Shopping', 'Clothing Store', 'Electronics'][Math.floor(Math.random() * 3)];
              break;
            case 'entertainment':
              amount = Math.floor(Math.random() * 150) + 15; // $15-$165
              description = ['Movie Tickets', 'Concert', 'Streaming Service'][Math.floor(Math.random() * 3)];
              break;
            case 'utilities':
              amount = Math.floor(Math.random() * 200) + 50; // $50-$250
              description = ['Electricity Bill', 'Internet Bill', 'Phone Bill'][Math.floor(Math.random() * 3)];
              break;
            default:
              amount = 50;
              description = 'Expense';
          }
          
          transactions.push({
            amount,
            type: 'EXPENSE',
            categoryId,
            accountId: Math.random() > 0.8 ? 'credit-card' : 'main-account',
            description,
            date,
          });
        }
      }
    }
  }

  // Add recent transactions
  transactions.push(...recentTransactions);

  // Create transactions in batches
  for (const transaction of transactions) {
    await prisma.transaction.create({
      data: {
        ...transaction,
        userId: user.id,
        currency: 'USD',
      },
    });
  }

  console.log(`✅ Created ${transactions.length} sample transactions`);

  // Create sample budgets
  const budgets = await Promise.all([
    prisma.budget.create({
      data: {
        name: 'Monthly Food Budget',
        amount: 600,
        spent: 245.30,
        period: 'MONTHLY',
        startDate: new Date(now.getFullYear(), now.getMonth(), 1),
        endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0),
        categoryId: 'food',
        userId: user.id,
        alertThreshold: 80,
        currency: 'USD',
      },
    }),
    prisma.budget.create({
      data: {
        name: 'Entertainment Budget',
        amount: 200,
        spent: 145.50,
        period: 'MONTHLY',
        startDate: new Date(now.getFullYear(), now.getMonth(), 1),
        endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0),
        categoryId: 'entertainment',
        userId: user.id,
        alertThreshold: 90,
        currency: 'USD',
      },
    }),
    prisma.budget.create({
      data: {
        name: 'Transportation Budget',
        amount: 300,
        spent: 125.75,
        period: 'MONTHLY',
        startDate: new Date(now.getFullYear(), now.getMonth(), 1),
        endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0),
        categoryId: 'transport',
        userId: user.id,
        alertThreshold: 75,
        currency: 'USD',
      },
    }),
  ]);

  console.log('✅ Created sample budgets');

  console.log('🎉 Database seeded successfully!');
  console.log('\n📋 Demo Account:');
  console.log('Email: demo@financetracker.com');
  console.log('Password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });