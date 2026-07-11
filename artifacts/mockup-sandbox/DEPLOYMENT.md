# Feedback Detector - Deployment Guide

## Overview
This document provides deployment instructions for the Feedback Detector Web SaaS application.

## Architecture
- **Frontend**: React + Vite + TypeScript (port 5173)
- **Backend**: Express + TypeScript (port 3000)
- **Database**: PostgreSQL
- **AI**: Google Gemini API

## Environment Variables

### Frontend (mockup-sandbox)
Create `.env` file in `artifacts/mockup-sandbox/`:

```env
VITE_API_URL=http://localhost:3000/api
```

For production (Vercel):
```env
VITE_API_URL=https://your-api-domain.com/api
```

### Backend (api-server)
Create `.env` file in `artifacts/api-server/`:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/feedback_detector
GEMINI_API_KEY=your_gemini_api_key
CORS_ORIGIN=http://localhost:5173,https://your-frontend-domain.com
JWT_SECRET=your_jwt_secret_key_min_32_chars
```

## Database Setup

### Local Development
1. Install PostgreSQL
2. Create database:
```sql
CREATE DATABASE feedback_detector;
```

3. Run database migrations:
```bash
cd artifacts/api-server
pnpm run db:push
```

### Production (Vercel Postgres)
1. Create a Vercel Postgres database
2. Copy the connection string to `DATABASE_URL`
3. Run migrations:
```bash
cd artifacts/api-server
pnpm run db:push
```

## Local Development

### Start Backend
```bash
cd artifacts/api-server
pnpm install
pnpm run dev
```

Backend will run on http://localhost:3000

### Start Frontend
```bash
cd artifacts/mockup-sandbox
pnpm install
pnpm run dev
```

Frontend will run on http://localhost:5173

## Vercel Deployment

### Frontend Deployment

1. **Install Vercel CLI**
```bash
npm i -g vercel
```

2. **Deploy Frontend**
```bash
cd artifacts/mockup-sandbox
vercel
```

3. **Set Environment Variables in Vercel Dashboard**
   - `VITE_API_URL`: Your backend API URL

4. **Configure Build Settings**
   - Build Command: `pnpm run build`
   - Output Directory: `dist`
   - Install Command: `pnpm install`

### Backend Deployment (Vercel or Railway)

#### Option 1: Vercel (Serverless Functions)
1. Create `vercel.json` in `artifacts/api-server/`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "src/index.ts",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "src/index.ts"
    }
  ]
}
```

2. Deploy:
```bash
cd artifacts/api-server
vercel
```

#### Option 2: Railway (Recommended for Express)
1. Create Railway account
2. Create new project
3. Add PostgreSQL database
4. Add environment variables
5. Deploy from GitHub

### Environment Variables Checklist

**Frontend:**
- [x] `VITE_API_URL` - Backend API URL

**Backend:**
- [x] `DATABASE_URL` - PostgreSQL connection string
- [x] `GEMINI_API_KEY` - Google Gemini API key
- [x] `CORS_ORIGIN` - Allowed frontend origins (comma-separated)
- [x] `JWT_SECRET` - Secret for JWT token signing (min 32 chars)

## API Endpoints

### Health
- `GET /api/health` - Health check

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (requires auth)

### Sentiment Analysis
- `POST /api/sentiment/full` - Full analysis with AI replies
- `POST /api/sentiment/analyze` - Sentiment analysis only
- `POST /api/sentiment/reply` - Generate AI reply
- `GET /api/sentiment/history` - Get analysis history

## Testing

### Test Authentication
```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### Test Sentiment Analysis
```bash
curl -X POST http://localhost:3000/api/sentiment/full \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"text":"I love your product! It\'s amazing.","sender":"John Doe","subject":"Great product"}'
```

## Security Considerations

1. **JWT Secret**: Use a strong, random secret (min 32 characters)
2. **Database URL**: Use connection pooling in production
3. **API Keys**: Never commit `.env` files to git
4. **CORS**: Restrict to your frontend domain only
5. **Rate Limiting**: Implement rate limiting for API endpoints
6. **HTTPS**: Always use HTTPS in production

## Monitoring

### Health Checks
- Frontend: Check if the app loads
- Backend: `GET /api/health`
- Database: Check connection logs

### Error Tracking
- Implement Sentry or similar for error tracking
- Monitor API response times
- Track Gemini API usage and limits

## Troubleshooting

### Common Issues

**Database Connection Failed**
- Verify `DATABASE_URL` is correct
- Check PostgreSQL is running
- Ensure database exists

**Gemini API Errors**
- Verify `GEMINI_API_KEY` is valid
- Check API quota/limits
- Review error messages in backend logs

**CORS Errors**
- Verify `CORS_ORIGIN` includes your frontend URL
- Check backend CORS configuration

**Build Failures**
- Ensure all dependencies are installed
- Check TypeScript compilation errors
- Verify environment variables are set

## Performance Optimization

1. **Frontend**
   - Enable code splitting
   - Optimize images
   - Use CDN for static assets

2. **Backend**
   - Implement response caching
   - Use connection pooling
   - Optimize database queries

## Backup Strategy

1. **Database Backups**
   - Daily automated backups
   - Point-in-time recovery
   - Backup retention policy

2. **Environment Variables**
   - Store securely in Vercel/Railway
   - Document all variables
   - Rotate secrets regularly

## Support

For issues or questions:
- Check logs in Vercel/Railway dashboard
- Review this documentation
- Check API endpoint responses
