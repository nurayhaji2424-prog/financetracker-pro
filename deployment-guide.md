# 🚀 Deployment Guide - FinanceTracker Pro

This guide covers deploying your finance application to popular cloud platforms.

## 📋 Pre-Deployment Checklist

- [ ] All environment variables configured
- [ ] Database migrations run successfully
- [ ] Frontend builds without errors
- [ ] Backend tests passing
- [ ] API endpoints tested

## 🗄️ Database Deployment

### Option 1: Neon (Recommended for PostgreSQL)
1. Sign up at [Neon.tech](https://neon.tech)
2. Create a new project
3. Copy the connection string
4. Update your `DATABASE_URL` environment variable

### Option 2: Railway PostgreSQL
1. Sign up at [Railway.app](https://railway.app)
2. Create new project → Add PostgreSQL
3. Copy the connection string from variables tab

### Option 3: Supabase
1. Sign up at [Supabase.com](https://supabase.com)
2. Create new project
3. Go to Settings → Database → Connection string

## 🖥️ Backend Deployment

### Railway (Recommended)
1. Connect your GitHub repository to Railway
2. Select the backend folder as root directory
3. Set environment variables:
```env
DATABASE_URL=your_postgresql_url
JWT_SECRET=your_super_secret_key_min_32_chars
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://your-frontend-domain.vercel.app
```
4. Deploy automatically triggers on git push

### Render
1. Connect GitHub repository
2. Create new Web Service
3. Set build command: `cd backend && npm install && npm run build`
4. Set start command: `cd backend && npm start`
5. Add environment variables in dashboard

### Heroku
```bash
# Install Heroku CLI
npm install -g heroku

# Login and create app
heroku login
heroku create your-financetracker-api

# Set environment variables
heroku config:set DATABASE_URL=your_postgresql_url
heroku config:set JWT_SECRET=your_secret_key
heroku config:set NODE_ENV=production

# Deploy
git subtree push --prefix=backend heroku main
```

## 🌐 Frontend Deployment

### Vercel (Recommended)
1. Connect GitHub repository to Vercel
2. Set framework preset to "Vite"
3. Set root directory to `frontend`
4. Add environment variable:
```env
VITE_API_URL=https://your-backend-domain.railway.app
```
5. Deploy automatically on git push

### Netlify
1. Connect GitHub repository
2. Set build command: `cd frontend && npm run build`
3. Set publish directory: `frontend/dist`
4. Add environment variable: `VITE_API_URL=your_backend_url`

### Manual Deployment
```bash
cd frontend
npm run build
# Upload 'dist' folder to your hosting provider
```

## ⚙️ Environment Variables Setup

### Backend Environment Variables
```env
# Database
DATABASE_URL="postgresql://user:pass@host:port/db?sslmode=require"

# Authentication
JWT_SECRET="your-super-secret-jwt-key-minimum-32-characters-long"
JWT_EXPIRES_IN="7d"

# Server
PORT=3001
NODE_ENV="production"
CORS_ORIGIN="https://your-frontend-domain.vercel.app"

# Email (Optional)
EMAIL_HOST="smtp.gmail.com"
EMAIL_PORT=587
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-specific-password"
EMAIL_FROM="FinanceTracker <noreply@financetracker.com>"

# External APIs (Optional)
CURRENCY_API_KEY="your-exchange-rate-api-key"
```

### Frontend Environment Variables
```env
VITE_API_URL="https://your-backend-domain.railway.app"
```

## 🔄 CI/CD Pipeline (GitHub Actions)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [ main ]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: cd backend && npm ci
      - name: Run tests
        run: cd backend && npm test
      - name: Deploy to Railway
        # Railway auto-deploys on push

  deploy-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: cd frontend && npm ci
      - name: Build
        run: cd frontend && npm run build
        env:
          VITE_API_URL: ${{ secrets.VITE_API_URL }}
      - name: Deploy to Vercel
        # Vercel auto-deploys on push
```

## 📊 Performance Optimization

### Backend Optimizations
1. Enable gzip compression
2. Set up Redis for caching
3. Implement connection pooling
4. Add request rate limiting

### Frontend Optimizations
1. Enable Vite's build optimizations
2. Implement code splitting
3. Add service worker for caching
4. Optimize images and assets

## 🔒 Security Checklist

- [ ] HTTPS enabled (automatic on Vercel/Railway)
- [ ] JWT secrets are strong and unique
- [ ] Database connections use SSL
- [ ] CORS properly configured
- [ ] Rate limiting implemented
- [ ] Input validation on all endpoints
- [ ] Error messages don't leak sensitive info
- [ ] Environment variables not committed to git

## 🔍 Monitoring & Logging

### Backend Monitoring
```javascript
// Add to your backend for basic monitoring
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});
```

### Error Tracking
Consider integrating:
- [Sentry](https://sentry.io) for error tracking
- [LogRocket](https://logrocket.com) for session replay
- [Datadog](https://datadoghq.com) for APM

## 🚀 Quick Deploy Commands

### Full Stack Deployment
```bash
# 1. Deploy database (Neon/Railway)
# 2. Deploy backend
git push origin main  # If using Railway/Render auto-deploy

# 3. Update frontend API URL
echo "VITE_API_URL=https://your-api-domain" > frontend/.env.production

# 4. Deploy frontend
git push origin main  # If using Vercel auto-deploy
```

### Manual Backend Deployment
```bash
cd backend
npm install
npm run build
npm run db:migrate  # Run on first deploy
npm start
```

### Manual Frontend Deployment
```bash
cd frontend
npm install
npm run build
# Upload dist/ folder to static hosting
```

## 🧪 Testing Deployed Application

1. **API Health Check**: Visit `https://your-api-domain/api/health`
2. **Authentication**: Test login/register flows
3. **CRUD Operations**: Test creating/editing transactions
4. **Responsive Design**: Test on mobile devices
5. **Performance**: Use Lighthouse for performance audit

## 📈 Scaling Considerations

### Database Scaling
- Enable connection pooling
- Add read replicas for heavy read workloads
- Implement database indexing

### Application Scaling
- Use horizontal scaling with load balancers
- Implement caching layers (Redis)
- Consider serverless functions for specific operations

### CDN Integration
- Use Vercel's global CDN for static assets
- Implement image optimization

## 🎯 Post-Deployment

1. **Monitor Application Logs**: Check for errors in production
2. **Set up Alerts**: Configure alerts for downtime/errors
3. **Backup Strategy**: Ensure database backups are automated
4. **SSL Certificate**: Verify HTTPS is working correctly
5. **Performance Testing**: Run load tests on critical endpoints

## 🆘 Troubleshooting Common Issues

### Database Connection Issues
```bash
# Test database connection
npx prisma db pull
```

### CORS Errors
- Ensure `CORS_ORIGIN` matches your frontend domain exactly
- Check if environment variables are properly set

### Build Failures
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### 502 Bad Gateway
- Check if backend service is running
- Verify port configuration
- Check backend logs for startup errors

Your FinanceTracker Pro application is now ready for production! 🎉