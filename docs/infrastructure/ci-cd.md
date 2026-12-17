# CI/CD Pipeline Documentation

## Overview

This document describes the continuous integration and deployment pipeline for the ERVION platform. The pipeline uses GitHub Actions with a free-first strategy targeting Vercel + Supabase.

## Pipeline Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      GITHUB ACTIONS PIPELINE                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐     │
│  │  Lint &      │    │   Tests      │    │   Build      │     │
│  │  Type Check  │───▶│  (Unit +     │───▶│  (Next.js    │     │
│  │  (ESLint +   │    │  Integration) │    │  Production) │     │
│  │  tsc)        │    │              │    │              │     │
│  └──────────────┘    └──────────────┘    └──────┬───────┘     │
│                                                 │              │
│  ┌──────────────┐    ┌──────────────┐          │              │
│  │  Preview     │◀───│  PR Merge    │◀─────────┘              │
│  │  Deploy      │    │  to Main     │                         │
│  │  (Auto on PR)│    │              │                         │
│  └──────────────┘    └──────┬───────┘                         │
│                             │                                 │
│                    ┌────────▼────────┐                         │
│                    │  Production     │                         │
│                    │  Deploy         │                         │
│                    │  (Manual Approve)                          │
│                    └─────────────────┘                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Workflow Files

### 1. CI Pipeline (`.github/workflows/ci.yml`)

**Triggers**: Push to `main`/`develop`, Pull Requests to `main`/`develop`

**Jobs**:
| Job | Purpose | Timeout |
|-----|---------|---------|
| `lint-and-typecheck` | ESLint + TypeScript compile check | 10 min |
| `test` | Unit + Integration tests with coverage | 15 min |
| `build` | Next.js production build | 20 min |
| `db-migrate-test` | Prisma migrations against test DB | 10 min |

**Concurrency**: Cancels in-progress runs for same PR/branch

**Required Secrets**:
- `TEST_DATABASE_URL` - Test database connection
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `UPSTASH_REDIS_REST_URL` - Upstash Redis REST URL (for rate limiting tests)
- `UPSTASH_REDIS_REST_TOKEN` - Upstash Redis REST Token (for rate limiting tests)

### 2. Preview Deployment (`.github/workflows/preview.yml`)

**Triggers**: Pull Request opened/synchronized/reopened (non-draft)

**Process**:
1. Checkout code
2. Install Vercel CLI
3. Pull Vercel environment info
4. Build project artifacts
5. Deploy to Vercel Preview
6. Comment PR with preview URL
7. Run smoke tests against preview URL

**Required Secrets**:
- `VERCEL_TOKEN` - Vercel access token
- `VERCEL_ORG_ID` - Vercel organization ID
- `VERCEL_PROJECT_ID` - Vercel project ID
- `UPSTASH_REDIS_REST_URL` - Upstash Redis REST URL
- `UPSTASH_REDIS_REST_TOKEN` - Upstash Redis REST Token

### 3. Production Deployment (`.github/workflows/deploy.yml`)

**Triggers**: Push to `main`, Manual workflow dispatch

**Approval Gate**: Requires `environment: production` (GitHub Environments)

**Process**:
1. Run full CI pipeline first (must pass)
2. Deploy to Vercel Production
3. Run smoke tests against production URL
4. Create deployment record in workflow summary

**Required Secrets**:
- All CI secrets
- `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`

## GitHub Environments Setup

### Development Environment
- **Name**: `development`
- **Protection Rules**: None (auto-deploy on PR)
- **Secrets**: Preview-specific secrets

### Preview Environment
- **Name**: `preview`
- **Protection Rules**: None
- **Secrets**: Vercel preview tokens, Upstash Redis credentials

### Production Environment
- **Name**: `production`
- **Protection Rules**: 
  - Required reviewers: Project Owner
  - Wait timer: 0 minutes
  - Deployment branches: `main` only
- **Secrets**: Production Vercel tokens, Supabase production keys, Upstash Redis credentials

## Local Development

```bash
# Start local database
docker-compose up -d postgres

# Run migrations
pnpm run prisma:migrate dev

# Start development server
pnpm run dev

# Run tests
pnpm test

# Type check
pnpm run type-check

# Lint
pnpm run lint

# Build
pnpm run build
```

## Free Tier Limits & Monitoring

### GitHub Actions
- **Free tier**: 2,000 minutes/month (private repos)
- **Warning at**: 1,600 minutes (80%)
- **Optimization**: 
  - Concurrency cancellation
  - pnpm caching
  - Job timeouts
  - Skip draft PR deployments

### Vercel
- **Build minutes**: 6,000/month
- **Bandwidth**: 100 GB/month
- **Functions**: 12 serverless functions
- **Warning at**: 80% of each limit

### Supabase
- **Database**: 500 MB
- **Bandwidth**: 2 GB/month
- **Storage**: 50 MB
- **Auth MAU**: 1 million
- **Warning at**: 80% of each limit

### Upstash Redis
- **Requests**: 10,000/day
- **Storage**: 256 MB
- **Databases**: Unlimited
- **Warning at**: 70% (7,000 requests/day)

## Troubleshooting

### CI Failures

**TypeScript errors**:
```bash
# Run locally
pnpm run type-check
```

**Lint errors**:
```bash
# Run locally
pnpm run lint
# Auto-fix
pnpm run lint -- --fix
```

**Test failures**:
```bash
# Run locally with coverage
pnpm test -- --coverage
```

**Build failures**:
```bash
# Run locally
pnpm run build
```

### Deployment Failures

**Vercel deployment fails**:
1. Check Vercel dashboard for build logs
2. Verify environment variables in Vercel project settings
3. Check function duration limits (30s max on free tier)

**Preview URL not accessible**:
1. Wait 30-60 seconds after deployment
2. Check Vercel deployment status
3. Verify smoke test timeout (currently 30s wait)

## Adding New Checks

To add a new CI check:

1. Add job to `.github/workflows/ci.yml`
2. Update `needs` in deploy workflow if required
3. Document in this file
4. Test on feature branch before merging

## Rollback Procedure

If production deployment has issues:

1. Go to Vercel Dashboard → Deployments
2. Find previous successful deployment
3. Click "..." → "Promote to Production"
4. Or use `vercel rollback` CLI command

See `docs/runbooks/rollback.md` for detailed procedure.

## Related Documents

- [Environment Setup](environment-setup.md)
- [Cost Analysis](cost-analysis.md)
- [Deployment Runbook](../runbooks/deployment.md)
- [Rollback Runbook](../runbooks/rollback.md)
- [Database Migration Runbook](../runbooks/database-migration.md)