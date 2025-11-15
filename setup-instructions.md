# 🚀 FinanceTracker Pro - Setup Instructions

A modern, secure finance web application with comprehensive expense tracking, budgeting, and analytics.

## 📋 Features Implemented

### ✅ Authentication & User Management
- Email/password registration and login
- JWT-based authentication with secure sessions
- Password reset functionality
- User profile management
- Role-based access control (User/Admin)
- Protected routes and middleware

### ✅ Dashboard & Analytics
- Clean, responsive dashboard with dark/light mode
- Balance overview and transaction summaries
- Interactive charts for income vs expenses
- Weekly and monthly analytics
- Budget utilization tracking
- Recent transactions display

### ✅ Finance Management
- Add/edit/delete income and expense transactions
- Smart category system with icons and colors
- Budget creation and tracking with alerts
- Multi-account support
- Transaction search and filtering
- Comprehensive analytics and reporting

### ✅ Modern UI/UX
- Fully responsive design (mobile, tablet, desktop)
- Professional design with Tailwind CSS
- Dark/light theme toggle
- Smooth animations and transitions
- Intuitive navigation and user experience

### ✅ Backend API
- RESTful API with comprehensive validation
- PostgreSQL database with Prisma ORM
- Secure password hashing and JWT tokens
- API documentation with Swagger
- Error handling and logging
- Database seeding with sample data

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **React Query** for state management and caching
- **React Hook Form** for form handling
- **Chart.js** for data visualization
- **React Router** for navigation
- **Zustand** for global state

### Backend
- **Node.js** with Express and TypeScript
- **PostgreSQL** with Prisma ORM
- **JWT** for authentication
- **Bcrypt** for password hashing
- **Joi** for validation
- **Winston** for logging
- **Swagger** for API documentation

## 📦 Installation & Setup

### Prerequisites
- Node.js 18 or higher
- PostgreSQL 14 or higher
- npm or yarn package manager

### 1. Install Dependencies
```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend && npm install

# Install backend dependencies
cd ../backend && npm install
```

### 2. Database Setup
```bash
# Navigate to backend directory
cd backend

# Copy environment file
cp .env.example .env

# Edit .env file with your database credentials
# DATABASE_URL="postgresql://username:password@localhost:5432/financetracker"
# JWT_SECRET="your-super-secret-jwt-key"

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed database with sample data
npm run db:seed
```

### 3. Start Development Servers

#### Option A: Start both servers simultaneously (recommended)
```bash
# From root directory
npm run dev
```

#### Option B: Start servers separately
```bash
# Terminal 1 - Backend (from backend directory)
cd backend
npm run dev

# Terminal 2 - Frontend (from frontend directory)
cd frontend
npm run dev
```

### 4. Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001
- **API Documentation**: http://localhost:3001/api/docs

### 5. Demo Account
Use the following credentials to test the application:
- **Email**: demo@financetracker.com
- **Password**: password123

## 🗄️ Database Schema

The application uses a comprehensive PostgreSQL schema with the following main entities:

- **Users**: User accounts with authentication and profile data
- **Accounts**: Financial accounts (checking, savings, credit cards, etc.)
- **Categories**: Transaction categories with icons and colors
- **Transactions**: Income and expense records with full details
- **Budgets**: Budget tracking with alerts and period management
- **Notifications**: System notifications for budget alerts, etc.

## 🚀 Deployment

### Frontend Deployment (Vercel/Netlify)
```bash
cd frontend
npm run build
# Deploy the 'dist' folder to your hosting platform
```

### Backend Deployment (Railway/Render/Heroku)
```bash
cd backend
npm run build
# Deploy with Node.js buildpack
# Set environment variables in your platform dashboard
```

### Environment Variables

#### Backend (.env)
```env
DATABASE_URL="postgresql://user:password@host:port/database"
JWT_SECRET="your-super-secret-jwt-key-minimum-32-characters"
JWT_EXPIRES_IN="7d"
PORT=3001
NODE_ENV="production"
CORS_ORIGIN="https://your-frontend-domain.com"

# Email Configuration (optional, for password reset)
EMAIL_HOST="smtp.gmail.com"
EMAIL_PORT=587
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-password"
EMAIL_FROM="FinanceTracker <noreply@financetracker.com>"

# External APIs (optional)
CURRENCY_API_KEY="your-exchange-rate-api-key"
```

#### Frontend (.env)
```env
VITE_API_URL="https://your-backend-domain.com"
```

## 🧪 Testing

```bash
# Backend tests
cd backend && npm test

# Frontend tests
cd frontend && npm test
```

## 📁 Project Structure

```
├── frontend/                 # React TypeScript frontend
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   │   ├── auth/         # Authentication components
│   │   │   └── navigation/   # Navigation components
│   │   ├── pages/           # Page components
│   │   │   ├── auth/        # Authentication pages
│   │   │   └── ...          # Other pages
│   │   ├── services/        # API service layer
│   │   ├── store/           # Global state management
│   │   ├── types/           # TypeScript type definitions
│   │   └── utils/           # Utility functions
├── backend/                 # Node.js Express backend
│   ├── src/
│   │   ├── controllers/     # Route controllers
│   │   ├── middleware/      # Express middleware
│   │   ├── routes/          # API route definitions
│   │   ├── scripts/         # Database scripts
│   │   └── utils/           # Backend utilities
│   ├── prisma/             # Database schema and migrations
└── ...
```

## 🔧 Available Scripts

### Root Directory
- `npm run dev` - Start both frontend and backend
- `npm run build` - Build both frontend and backend
- `npm run install:all` - Install all dependencies

### Backend
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with sample data
- `npm run db:studio` - Open Prisma Studio

### Frontend
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## 🌟 Key Features Demonstration

1. **Authentication Flow**: Complete signup/login with validation
2. **Dashboard**: Overview with charts, recent transactions, and budget alerts
3. **Transaction Management**: Add, edit, delete transactions with categories
4. **Budget Tracking**: Create budgets with automatic progress tracking
5. **Analytics**: Comprehensive charts and spending analysis
6. **Responsive Design**: Works seamlessly on all devices
7. **Dark/Light Mode**: Theme toggle with persistent preferences

## 🔒 Security Features

- JWT token-based authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- Input validation and sanitization
- CORS configuration
- Helmet.js security headers
- Protected routes and middleware

## 🎯 Next Steps & Enhancements

The core application is complete and functional. Potential enhancements include:

- Social login (Google/Apple OAuth)
- Multi-currency support with real-time rates
- Export functionality (CSV/PDF)
- Email notifications
- Mobile app development
- Advanced analytics and insights
- Receipt photo upload
- Recurring transactions
- Investment tracking
- Multi-user support for families

## 📞 Support

For any issues or questions:
1. Check the console logs for error details
2. Ensure all environment variables are set correctly
3. Verify database connection and migrations
4. Review the API documentation at `/api/docs`

The application is ready for production use with a complete feature set for personal finance management!