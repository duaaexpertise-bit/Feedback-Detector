# Production Deployment Guide

This guide walks you through deploying the Feedback Detector application to production.

## Prerequisites

- Vercel account (free tier works)
- PostgreSQL database (Neon, Supabase, Railway, or Render)
- Google Gemini API key
- Git repository with the code

---

## Step 1: Create Production PostgreSQL Database

### Option A: Neon (Recommended - Free Tier)

1. Go to https://neon.tech
2. Sign up or log in
3. Click "Create a project"
4. Choose a name (e.g., "feedback-detector")
5. Select a region closest to your users
6. Click "Create Project"
7. Copy the connection string from the dashboard
8. Format: `postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`

### Option B: Supabase

1. Go to https://supabase.com
2. Sign up or log in
3. Click "New Project"
4. Choose a name and database password
5. Wait for project to be created (~2 minutes)
6. Go to Settings → Database
7. Copy the connection string
8. Format: `postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres`

### Option C: Railway

1. Go to https://railway.app
2. Sign up or log in
3. Click "New Project" → "Provision PostgreSQL"
4. Railway will create the database
5. Click on the database → "Connect"
6. Copy the connection string

### Option D: Render

1. Go to https://render.com
2. Sign up or log in
3. Click "New" → "PostgreSQL"
4. Choose a name and region
5. Click "Create Database"
6. Copy the internal database URL

---

## Step 2: Run Database Migrations

Once you have your `DATABASE_URL`, run the migrations:

```bash
cd artifacts/api-server
# Set your DATABASE_URL temporarily
export DATABASE_URL="your_database_url_here"
pnpm run db:push
```

This will create the `users` and `analyses` tables in your production database.

---

## Step 3: Generate JWT Secret

Generate a secure random string for JWT_SECRET:

```bash
# Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Using OpenSSL
openssl rand -hex 32
```

Copy the output - you'll need it for environment variables.

---

## Step 4: Deploy Backend to Vercel

### 4.1 Push Code to GitHub

If not already done:
```bash
git add .
git commit -m "Ready for production deployment"
git push origin main
```

### 4.2 Deploy Backend

1. Go to https://vercel.com
2. Click "Add New" → "Project"
3. Import your GitHub repository
4. Select the `artifacts/api-server` directory (or configure root directory)
5. Configure settings:
   - **Framework Preset**: Other
   - **Build Command**: `pnpm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `pnpm install`
6. Click "Deploy"

### 4.3 Set Backend Environment Variables

After deployment, go to your project settings → Environment Variables:

Add these variables:
```
DATABASE_URL = your_postgresql_connection_string
GEMINI_API_KEY = your_google_gemini_api_key
CORS_ORIGIN = https://your-frontend-domain.vercel.app
JWT_SECRET = your_generated_jwt_secret
JWT_EXPIRES_IN = 24h
LOG_LEVEL = info
NODE_ENV = production
```

### 4.4 Redeploy

After adding environment variables, click "Redeploy" in the deployments tab.

### 4.5 Copy Backend URL

Once deployed, copy your backend URL (e.g., `https://your-backend.vercel.app`)

---

## Step 5: Deploy Frontend to Vercel

### 5.1 Deploy Frontend

1. Go to https://vercel.com
2. Click "Add New" → "Project"
3. Import your GitHub repository
4. Select the `artifacts/mockup-sandbox` directory
5. Configure settings:
   - **Framework Preset**: Vite
   - **Build Command**: `pnpm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `pnpm install`
6. Click "Deploy"

### 5.2 Set Frontend Environment Variable

Go to project settings → Environment Variables:

```
VITE_API_URL = https://your-backend.vercel.app/api
```

### 5.3 Redeploy

After adding the environment variable, click "Redeploy".

### 5.4 Copy Frontend URL

Once deployed, copy your frontend URL (e.g., `https://your-frontend.vercel.app`)

---

## Step 6: Update CORS Origin

Go back to your backend project in Vercel → Environment Variables:

Update `CORS_ORIGIN` to include your frontend URL:
```
CORS_ORIGIN = https://your-frontend.vercel.app
```

Redeploy the backend.

---

## Step 7: Test the Live Application

### Test Checklist

1. **Open your frontend URL** in a browser

2. **Register a new user**
   - Click "Get Started" or navigate to `/signup`
   - Fill in name, email, password
   - Submit
   - Should redirect to dashboard

3. **Login**
   - Logout if logged in
   - Navigate to `/login`
   - Enter credentials
   - Submit
   - Should redirect to dashboard

4. **Analyze Feedback**
   - Navigate to `/analyzer`
   - Paste feedback text
   - Click "Analyze"
   - Should display sentiment, confidence, urgency, indicators
   - Should show AI-generated replies

5. **Generate Reply**
   - In the analyzer, click "Regenerate" on a reply
   - Should generate a new response

6. **Check History**
   - Navigate to `/history`
   - Should see your analysis
   - Try search and filters

7. **Test Settings**
   - Navigate to `/settings`
   - Toggle dark mode
   - Check API status
   - Test logout

### Troubleshooting

**CORS Error:**
- Verify `CORS_ORIGIN` includes your frontend URL
- Redeploy backend after changing

**Database Connection Error:**
- Verify `DATABASE_URL` is correct
- Check database is accessible
- Run migrations again

**Gemini API Error:**
- Verify `GEMINI_API_KEY` is valid
- Check API quota/limits
- Review backend logs

**Build Error:**
- Check build logs in Vercel
- Verify all dependencies are installed
- Check TypeScript compilation errors

---

## Step 8: Monitor and Maintain

### Check Logs

- Go to Vercel project → Logs
- Monitor for errors
- Set up log retention

### Set Up Alerts

- Vercel provides built-in error alerts
- Configure email notifications for failed deployments

### Database Backups

- Neon/Railway/Render provide automatic backups
- Verify backup schedule in your database provider

### Update Dependencies

Regularly update dependencies:
```bash
cd artifacts/api-server
pnpm update

cd artifacts/mockup-sandbox
pnpm update
```

---

## Security Checklist

- [ ] JWT_SECRET is strong (32+ characters)
- [ ] DATABASE_URL uses SSL (sslmode=require)
- [ ] CORS_ORIGIN is restricted to your domain
- [ ] GEMINI_API_KEY is not exposed in frontend
- [ ] Rate limiting is enabled (✅ already implemented)
- [ ] Input validation is enabled (✅ already implemented)
- [ ] HTTPS is enforced (✅ Vercel provides this)

---

## Cost Estimate

**Free Tier:**
- Vercel: Free (100GB bandwidth, unlimited deployments)
- Neon: Free tier (0.5GB storage, ~300 hours compute)
- Gemini: Free tier (15 requests/minute)

**Estimated Monthly Cost:**
- $0 - $10 for small to medium usage
- Scale up as needed

---

## Next Steps

After successful deployment:

1. **Set up custom domain** (optional)
   - Purchase domain
   - Configure in Vercel
   - Update CORS_ORIGIN

2. **Add monitoring** (optional)
   - Vercel Analytics
   - Sentry for error tracking
   - APM for performance monitoring

3. **Set up CI/CD** (optional)
   - GitHub Actions for automated testing
   - Auto-deploy on merge to main

4. **Add analytics** (optional)
   - Google Analytics
   - Mixpanel
   - PostHog

---

## Support

If you encounter issues:

1. Check Vercel deployment logs
2. Review database connection
3. Verify environment variables
4. Check this guide's troubleshooting section
5. Review the main DEPLOYMENT.md file

---

**Congratulations! Your Feedback Detector application is now live! 🎉**
