# Environment Setup Guide

This guide covers setting up development, preview, and production environments for the ERVION platform.

## Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   DEVELOPMENT   │    │    PREVIEW      │    │  PRODUCTION     │
├─────────────────┤    ├─────────────────┤    ├─────────────────┤
│ Local machine   │    │ Vercel Preview  │    │ Vercel Prod     │
│ Docker Postgres │    │ Supabase Preview│    │ Supabase Prod   │
│ .env.local      │    │ GitHub Environ. │    │ GitHub Environ. │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 1. Local Development Setup

### Prerequisites

- Node.js 20.x
- pnpm 9.x
- Docker Desktop (for local PostgreSQL)
- Git
- Vercel CLI (optional): `npm i -g vercel`
- Supabase CLI (optional): `npm i -g supabase`
- Upstash Redis account (for rate limiting): Create at [upstash.com](https://upstash.com)

### Step 1: Clone and Install

```bash
git clone https://github.com/ervion/platform.git
cd platform
pnpm install
```

### Step 2: Start Local Database

```bash
# Start PostgreSQL container
docker-compose up -d postgres

# Verify it's running
docker-compose ps
# Should show: ervion-postgres  Up  Healthy
```

### Step 3: Configure Environment Variables

```bash
# Copy example file
cp .env.example .env.local

# Edit with your values
# Required for local dev:
# - DATABASE_URL (use docker-compose postgres)
# - NEXT_PUBLIC_SUPABASE_URL (use local Supabase or cloud)
# - NEXT_PUBLIC_SUPABASE_ANON_KEY
# - SUPABASE_SERVICE_ROLE_KEY
```

**Local `.env.local` example**:
```env
# Local PostgreSQL (docker-compose)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres
DATABASE_URL_DIRECT=postgresql://postgres:postgres@localhost:5432/postgres

# Use Supabase local dev OR cloud project
# For cloud project (recommended for auth):
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Local development URL
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Step 4: Run Migrations

```bash
# Generate Prisma client
pnpm run prisma:generate

# Run migrations against local DB
pnpm run prisma:migrate dev --name init
```

### Step 5: Start Development Server

```bash
pnpm run dev
# Open http://localhost:3000
```

### Step 6: Optional - Prisma Studio

```bash
pnpm run prisma:studio
# Opens http://localhost:5555
```

## 2. Supabase Setup

### Option A: Supabase Cloud (Recommended)

1. Create project at [supabase.com](https://supabase.com)
2. Go to Settings → API to get:
   - Project URL
   - Anon (public) key
   - Service role (secret) key
3. Go to Settings → Database → Connection pooling to get:
   - Pooler URL (for `DATABASE_URL`)
   - Direct URL (for `DATABASE_URL_DIRECT`)
4. Enable Authentication providers in Authentication → Providers
5. Configure RLS policies (see `docs/database/rls-policies.sql`)

### Option B: Local Supabase (Advanced)

```bash
# Install Supabase CLI
npm i -g supabase

# Start local stack
supabase start

# This provides:
# - PostgreSQL on localhost:54322
# - Auth on localhost:54321
# - Storage on localhost:54323
# - Realtime on localhost:54324
# - Studio on localhost:54323

# Get local keys
supabase status
```

### Supabase Project Configuration

**Auth Settings**:
- Site URL: `https://ervion.vercel.app` (production) / `http://localhost:3000` (dev)
- Redirect URLs: Add `/auth/callback` for each environment
- Email templates: Customize in Authentication → Email Templates

**Database**:
- Run migrations: `supabase db push` or use Prisma migrate
- Enable RLS on all tables
- Configure connection pooling (transaction mode, port 6543)

**Storage**:
- Create buckets: `avatars`, `resumes`, `certificates`
- Set bucket policies (public/private as needed)

## Upstash Redis Setup (Rate Limiting)

### Step 1: Create Upstash Account

1. Go to [upstash.com](https://upstash.com) and sign up (GitHub/Google/Email)
2. Free tier: 10,000 requests/day, 256 MB storage, unlimited databases

### Step 2: Create Redis Database

1. Click "Create Database"
2. Name: `ervion-rate-limit` (or similar)
3. Region: Choose closest to your Vercel region (e.g., `us-east-1` for Vercel US East)
4. Type: **Redis** (not Kafka)
5. Click "Create"

### Step 3: Get REST API Credentials

1. Click on your database name
2. Go to **REST API** tab
3. Copy:
   - **REST URL** → `UPSTASH_REDIS_REST_URL`
   - **REST Token** → `UPSTASH_REDIS_REST_TOKEN`

### Step 4: Configure Environment Variables

**Local Development (`.env.local`)**:
```env
UPSTASH_REDIS_REST_URL=https://your-db-name.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-rest-token-here
```

**Vercel Project Settings → Environment Variables** (add for Preview and Production):
| Variable | Description | Required |
|----------|-------------|----------|
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL | Yes |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST Token | Yes |

**GitHub Environments** (Preview and Production):
- Add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` as secrets

### Step 5: Verify Connection

```bash
# Test REST API
curl -X POST "$UPSTASH_REDIS_REST_URL/set/test-key" \
  -H "Authorization: Bearer $UPSTASH_REDIS_REST_TOKEN" \
  -d '"test-value"'

curl "$UPSTASH_REDIS_REST_URL/get/test-key" \
  -H "Authorization: Bearer $UPSTASH_REDIS_REST_TOKEN"
# Should return: "test-value"
```

### Free Tier Limits & Monitoring

| Resource | Free Limit | Upgrade Path |
|----------|------------|--------------|
| Requests/day | 10,000 | Pro: $0.50/million requests |
| Storage | 256 MB | Pro: $0.25/GB/month |
| Databases | Unlimited | N/A |
| Concurrent connections | Unlimited | N/A |

**Monitoring**: Check usage in Upstash Console → Database → Metrics
**Alert Threshold**: 7,000 requests/day (70%) → Investigate optimization
**Upgrade Trigger**: 8,000 requests/day for 2 consecutive weeks → Project Owner approval

## 3. Vercel Setup

### Step 1: Connect Repository

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "Add New..." → "Project"
3. Import GitHub repository: `ervion/platform`
4. Configure:
   - Framework Preset: Next.js
   - Build Command: `pnpm run build`
   - Output Directory: `.next`
   - Install Command: `pnpm install --frozen-lockfile`

### Step 2: Configure Environment Variables

In Vercel Project Settings → Environment Variables, add for **Production**, **Preview**, and **Development**:

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Yes |
| `DATABASE_URL` | Pooled PostgreSQL URL | Yes |
| `NEXT_PUBLIC_SITE_URL` | Production site URL | Yes |
| `VERCEL_TOKEN` | Vercel access token | CI only |
| `VERCEL_ORG_ID` | Vercel org ID | CI only |
| `VERCEL_PROJECT_ID` | Vercel project ID | CI only |

### Step 3: Custom Domain (Production)

1. Go to Project Settings → Domains
2. Add custom domain: `ervion.com` (or your domain)
3. Configure DNS:
   - A record: `@` → `76.76.21.21` (Vercel IP)
   - CNAME: `www` → `cname.vercel-dns.com`
4. SSL auto-provisioned by Vercel

## 4. GitHub Environments Setup

### Development Environment
```
Settings → Environments → New Environment: "development"
- Protection rules: None
- Secrets: (none required for local dev)
```

### Preview Environment
```
Settings → Environments → New Environment: "preview"
- Protection rules: None
- Secrets:
  - VERCEL_TOKEN
  - VERCEL_ORG_ID
  - VERCEL_PROJECT_ID
  - UPSTASH_REDIS_REST_URL
  - UPSTASH_REDIS_REST_TOKEN
```

### Production Environment
```
Settings → Environments → New Environment: "production"
- Protection rules:
  ☑ Required reviewers: [Project Owner GitHub username]
  ☑ Wait timer: 0 minutes
  ☑ Deployment branches: "Selected branches" → main
- Secrets:
  - VERCEL_TOKEN
  - VERCEL_ORG_ID
  - VERCEL_PROJECT_ID
  - UPSTASH_REDIS_REST_URL
  - UPSTASH_REDIS_REST_TOKEN
  - NEXT_PUBLIC_SUPABASE_URL (production)
  - NEXT_PUBLIC_SUPABASE_ANON_KEY (production)
  - SUPABASE_SERVICE_ROLE_KEY (production)
  - DATABASE_URL (production pooled)
  - NEXT_PUBLIC_SITE_URL (https://ervion.vercel.app)
```

## 5. GitHub Actions Secrets

Go to Repository Settings → Secrets and variables → Actions → New repository secret:

### Required for CI
| Secret | Source |
|--------|--------|
| `TEST_DATABASE_URL` | Separate test DB (Supabase preview branch or local) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL (for rate limiting tests) |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST Token (for rate limiting tests) |

### Required for Deployments
| Secret | Source |
|--------|--------|
| `VERCEL_TOKEN` | Vercel Account Settings → Tokens |
| `VERCEL_ORG_ID` | Vercel CLI: `vercel inspect <deployment>` or Project Settings |
| `VERCEL_PROJECT_ID` | Vercel CLI or Project Settings |
| `SUPABASE_ACCESS_TOKEN` | Supabase Dashboard → Settings → Access Tokens |
| `SUPABASE_PROJECT_REF` | Supabase Dashboard → URL (project ref) |

### Getting Vercel IDs

```bash
# Login to Vercel
vercel login

# List projects
vercel project ls

# Or inspect a deployment
vercel inspect <deployment-url>
# Look for "Project ID" and "Org ID"
```

## 6. Environment Parity Checklist

Ensure all environments have:

- [ ] Same Node.js version (20.x)
- [ ] Same pnpm version (9.x)
- [ ] Same PostgreSQL version (15)
- [ ] Same Prisma schema
- [ ] All required environment variables (including Upstash Redis)
- [ ] Supabase RLS policies applied
- [ ] Database migrations applied
- [ ] Storage buckets created
- [ ] Auth providers configured
- [ ] Custom domain SSL (production)
- [ ] Upstash Redis database accessible
- [ ] Rate limiting functional (test with 429 responses)

## 7. Troubleshooting

### Database Connection Issues

**Local**: Verify Docker container is healthy
```bash
docker-compose logs postgres
docker-compose exec postgres pg_isready -U postgres
```

**Cloud**: Verify pooler URL format
```
postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres
```

### Auth Not Working

1. Check Supabase Auth redirect URLs match deployment URL
2. Verify `NEXT_PUBLIC_SITE_URL` matches exactly (no trailing slash)
3. Check middleware.ts for correct cookie handling

### Build Failures on Vercel

1. Check build logs in Vercel dashboard
2. Verify all env vars are set for correct environment
3. Check function duration (30s limit on free tier)
4. Verify Prisma generate runs in build

### Preview Deployment Not Showing

1. Check GitHub Actions workflow run
2. Verify PR is not draft
3. Check Vercel dashboard for deployment
4. Verify `VERCEL_TOKEN` has correct permissions

## 8. Quick Reference Commands

```bash
# Local development
docker-compose up -d postgres
pnpm run dev

# Database
pnpm run prisma:generate
pnpm run prisma:migrate dev --name <name>
pnpm run prisma:studio

# Testing
pnpm test
pnpm run type-check
pnpm run lint

# Build
pnpm run build

# Vercel CLI
vercel login
vercel pull --environment=development
vercel deploy --prebuilt

# Supabase CLI
supabase login
supabase link --project-ref <ref>
supabase db push
supabase status

# Upstash Redis
# Test connection
curl -X POST "$UPSTASH_REDIS_REST_URL/set/test-key" \
  -H "Authorization: Bearer $UPSTASH_REDIS_REST_TOKEN" \
  -d '"test-value"'
curl "$UPSTASH_REDIS_REST_URL/get/test-key" \
  -H "Authorization: Bearer $UPSTASH_REDIS_REST_TOKEN"
```