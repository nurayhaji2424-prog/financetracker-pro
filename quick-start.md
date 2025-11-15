# 🚀 Quick Start Guide - FinanceTracker Pro

Get your finance application running in under 5 minutes!

## ⚡ Super Quick Setup

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Setup Database
```bash
# Copy environment file
cp backend/.env.example backend/.env

# Edit the .env file with your database details:
# DATABASE_URL="postgresql://username:password@localhost:5432/financetracker"
# JWT_SECRET="your-super-secret-jwt-key-minimum-32-characters"

# Setup database
npm run db:setup
```

### 3. Start Development
```bash
npm run dev
```

### 4. Open Application
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:3001
- **API Docs**: http://localhost:3001/api/docs

### 5. Login with Demo Account
- **Email**: demo@financetracker.com
- **Password**: password123

## 🎯 What You Get

✅ **Complete Authentication System**
- Login, register, password reset flows
- JWT-based secure sessions
- Protected routes and API endpoints

✅ **Financial Dashboard**
- Real-time balance overview
- Interactive spending charts
- Budget alerts and insights
- Recent transactions feed

✅ **Transaction Management**
- Add income and expense transactions
- Smart categorization with icons
- Search and filter capabilities
- Multi-account support

✅ **Budget Tracking**
- Create budgets by category
- Visual progress indicators
- Automatic spending alerts
- Monthly/weekly/quarterly periods

✅ **Analytics & Reports**
- Spending breakdowns by category
- Monthly trends and insights
- Top spending categories
- Income vs expense analysis

✅ **Modern UI/UX**
- Fully responsive design
- Dark/light mode toggle
- Professional styling
- Mobile-optimized interface

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Chart.js
- **Backend**: Node.js, Express, PostgreSQL, Prisma
- **Authentication**: JWT tokens with secure sessions
- **Database**: PostgreSQL with comprehensive schema

## 📊 Pre-loaded Demo Data

The seed script creates:
- Demo user account
- 3 financial accounts (checking, savings, credit card)
- 12 transaction categories with icons
- 6 months of sample transactions
- 3 active budgets with progress tracking
- Realistic financial data for testing

## 🚀 Ready to Deploy?

See `deployment-guide.md` for one-click deployment to:
- **Frontend**: Vercel or Netlify
- **Backend**: Railway or Render
- **Database**: Neon or Supabase

## 🔧 Available Commands

```bash
# Development
npm run dev                 # Start both frontend and backend
npm run dev:frontend        # Frontend only
npm run dev:backend         # Backend only

# Database
npm run db:setup           # Complete database setup
cd backend && npm run db:studio  # Open Prisma Studio

# Production
npm run build              # Build both for production
npm start                  # Start production server
```

## ⚡ Quick Troubleshooting

**Database connection issues?**
- Verify PostgreSQL is running
- Check DATABASE_URL in backend/.env
- Run `cd backend && npx prisma db pull` to test connection

**Port conflicts?**
- Frontend (5173) or Backend (3001) ports in use
- Kill processes: `lsof -ti:3001 | xargs kill`

**Build errors?**
- Clear cache: `rm -rf node_modules && npm run install:all`
- Update dependencies: `npm update`

## 🎉 Next Steps

1. **Customize Categories**: Add your own transaction categories
2. **Create Budgets**: Set up budgets for your spending categories  
3. **Add Transactions**: Start tracking your real financial data
4. **Explore Analytics**: Check out the insights and charts
5. **Deploy to Production**: Use the deployment guide for going live

Your professional finance tracking application is ready to use! 🎯