# GitHub Actions CI/CD Setup Guide

## Overview

This guide covers the complete setup of GitHub Actions for the ERVION platform, including required secrets, environment protection rules, and workflow configuration.

---

## Required GitHub Secrets

Add these in **GitHub Repository → Settings → Secrets and variables → Actions → New repository secret**:

### Vercel Credentials (Required for Deployment)

| Secret Name | Value Source | Description |
|-------------|--------------|-------------|
| `VERCEL_TOKEN` | Vercel Account Settings → Tokens → Create Token | Personal access token with project access |
| `VERCEL_ORG_ID` | Vercel Settings → General → Organization ID | Team/organization identifier |
| `VERCEL_PROJECT_ID` | Vercel Project Settings → General → Project ID | Project identifier |

**To get Vercel credentials:**
1. Go to https://vercel.com/account/tokens
2. Create new token: Name "GitHub Actions ERVION", Scope: Full Account
3. Go to Project → Settings → General → Copy Organization ID and Project ID

### Supabase Credentials (Required for CI Tests & Build)

| Secret Name | Value Source | Description |
|-------------|--------------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Settings → API | Project URL (e.g., `https://ueouoggdjbgkkuhjtnxi.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Settings → API | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard → Settings → API | **Secret** service role key (keep secure!) |
| `DATABASE_URL` | Supabase Dashboard → Settings → Database → Connection pooling (port 6543) | Pooled connection string for serverless |
| `TEST_DATABASE_URL` | Supabase Dashboard → Create separate test database or use same | Test database connection (can be same as production for now) |

### Upstash Redis (Required for Rate Limiting)

| Secret Name | Value Source | Description |
|-------------|--------------|-------------|
| `UPSTASH_REDIS_REST_URL` | Upstash Console → Database → REST API URL | e.g., `https://us1-ervion.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Console → Database → REST API Token | REST API token |

### Optional: Codecov (For Coverage Reporting)

| Secret Name | Value Source | Description |
|-------------|--------------|-------------|
| `CODECOV_TOKEN` | Codecov.io → Repository → Settings → Repository Upload Token | Upload coverage reports |

---

## GitHub Environment Protection

### Create Production Environment

1. Go to **Repository → Settings → Environments**
2. Click **New environment**
3. Name: `production`
4. Configure:
   - **Required reviewers**: Add your GitHub username/team
   - **Wait timer**: 5 minutes (optional but recommended)
   - **Deployment branches**: Selected branches → `main`
   - **Environment secrets**: Add production-specific secrets here (optional, can use repo secrets)

### Environment Variables (Optional - for production-specific values)

In **Environment → production → Environment variables**:

| Name | Value |
|------|-------|
| `NEXT_PUBLIC_SITE_URL` | `https://ervion.tech` |
| `DATABASE_URL` | Production pooled connection string |

---

## Workflow Files Overview

### `.github/workflows/ci.yml` — Main CI/CD Pipeline

**Triggers:** Push to `main`, PRs to `main`

**Jobs:**
1. `lint-and-test` — Type check, lint, unit tests
2. `db-migrate-test` — Test migrations against test DB (PRs only)
3. `build-verification` — Production build verification
4. `deploy-preview` — Deploy to Vercel Preview (PRs only)
5. `deploy-production` — Deploy to Vercel Production (main branch, requires approval)

### `.github/workflows/preview.yml` — Preview Deployments

**Triggers:** PR opened/synchronized/reopened

**Jobs:**
1. `deploy-preview` — Deploy to Vercel Preview
2. `smoke-tests` — Basic health checks on preview URL

### `.github/workflows/deploy.yml` — Manual Production Deploy

**Triggers:** Manual workflow dispatch, push to main

**Jobs:**
1. `ci-checks` — Reuses ci.yml
2. `deploy-production` — Vercel CLI deploy with smoke tests
3. `notify` — Creates issue on failure

---

## Upstash Redis Setup (Rate Limiting)

### Create Database

1. Go to https://console.upstash.com
2. Click **Create Database**
3. Name: `ervion-rate-limit`
4. Region: Choose closest to Vercel region (`iad1` = US East)
5. Type: **Redis** (not Kafka)
6. Plan: **Free** (10,000 requests/day, 256 MB)
7. Click **Create**

### Get Credentials

1. Click on the created database
2. Go to **REST API** tab
3. Copy:
   - `UPSTASH_REDIS_REST_URL` (e.g., `https://us1-ervion.upstash.io`)
   - `UPSTASH_REDIS_REST_TOKEN` (starts with `A...`)

### Add to Vercel

1. Vercel Dashboard → Project → Settings → Environment Variables
2. Add both secrets for **Production**, **Preview**, and **Development**
3. Redeploy if already deployed

### Add to GitHub

Add as repository secrets (see table above)

---

## Local Development Setup

### Clone and Configure

```bash
cd E:\OpenCode\Platform

# Copy environment template
cp .env.example .env.local

# Edit .env.local with your local values:
# - Use Supabase local or cloud development project
# - UPSTASH: Use local Redis (docker run -p 8079:8079 upstash/redis) or cloud dev database
# - NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Install Dependencies

```bash
pnpm install
pnpm run prisma:generate
```

### Run Development Server

```bash
pnpm run dev
# Open http://localhost:3000
```

---

## First Production Deployment

### Prerequisites Checklist

- [ ] Vercel project created and linked to GitHub repo
- [ ] Supabase production project created (`ervion-production`, ref: `ueouoggdjbgkkuhjtnxi`)
- [ ] Upstash Redis database created
- [ ] All GitHub secrets added
- [ ] GitHub `production` environment configured with required reviewers
- [ ] Domain `ervion.tech` configured in Vercel (DNS propagated)
- [ ] Supabase Auth URLs updated to `https://ervion.tech`

### Deploy

```bash
cd E:\OpenCode\Platform

# Ensure all changes committed
git add -A
git commit -m "feat: production deployment ready - all phases complete"
git push origin main
```

### What Happens

1. **GitHub Actions triggers** on push to `main`
2. **CI runs**: lint → type-check → test → build → migration test
3. **Preview deployment** created (if PR)
4. **Production deployment** waits for manual approval in GitHub Environments
5. **Approve** in GitHub → Actions → Workflow run → "Deploy Production" → "Review deployments" → **Approve**
6. **Vercel deploys** to production
7. **Smoke tests** run against `https://ervion.tech`
8. **Success**: Site live at `https://ervion.tech`

---

## Rollback Procedure

### Via Vercel Dashboard (Fastest)

1. Go to Vercel Dashboard → Project → **Deployments**
2. Find previous successful deployment
3. Click **...** → **Promote to Production**

### Via GitHub Actions

1. Go to Actions → **Production Deployment** workflow
2. Click **Re-run jobs** on last successful run
3. Or: `git revert <commit>` → push → new deployment

---

## Monitoring & Alerts

### Vercel Analytics (Free)

- Enabled automatically for Vercel projects
- View at: Vercel Dashboard → Project → **Analytics**

### Uptime Monitoring

**Option A: UptimeRobot (Free - 50 monitors)**
1. https://uptimerobot.com
2. Add monitor: `https://ervion.tech/api/health`
3. Interval: 5 minutes
4. Alert contacts: Email, webhook to Slack/Discord

**Option B: Cron-job.org (Free)**
1. https://cron-job.org
2. Create job: GET `https://ervion.tech/api/health` every 5 min
3. Alert on non-200 response

### Error Tracking: Sentry (Free Tier)

1. https://sentry.io → Create project → Next.js
2. Add `SENTRY_DSN` to Vercel env vars
3. Install SDK: `pnpm add @sentry/nextjs`
4. Configure per Next.js docs

---

## Cost Summary (Free Tier Limits)

| Service | Free Tier Limit | ERVION Usage | Upgrade Trigger |
|---------|----------------|--------------|-----------------|
| Vercel | 100 GB bandwidth, 6k build min/mo | ~10 GB, ~500 min | High traffic, frequent deploys |
| Supabase | 500 MB DB, 2 GB bandwidth, 1M auth MAU | ~100 MB, ~500 MB, ~10k MAU | Data growth, user growth |
| Upstash | 10k requests/day, 256 MB | ~1k/day | Rate limit traffic growth |
| GitHub Actions | 2000 min/mo (private) | ~200 min | More workflows, longer builds |
| **Total** | **$0/month** | | |

---

## Troubleshooting

### Build Fails: "Module not found"

- Check `pnpm-lock.yaml` is committed
- Verify all dependencies in `package.json`
- Run `pnpm install --frozen-lockfile` locally

### Deployment Fails: "Environment variable not found"

- Check secret name matches exactly (case-sensitive)
- Verify secret added to correct environment (Production/Preview)
- Redeploy after adding secrets

### Vercel Deploy: "Project not found"

- Verify `VERCEL_PROJECT_ID` and `VERCEL_ORG_ID`
- Check token has access to the project
- Re-create token with correct scope

### Database Connection Fails

- Use **pooled connection** (port 6543) for serverless
- Verify IP allowlist in Supabase (0.0.0.0/0 for Vercel)
- Check connection string format

### Rate Limiting Not Working

- Verify Upstash credentials in Vercel env vars
- Check Upstash dashboard for request counts
- Ensure Redis database not paused (free tier pauses after 7 days inactivity)

---

## Security Notes

- **Never commit** `.env.local` or real secrets
- **Rotate** Vercel token quarterly
- **Use** GitHub Environments for production secrets
- **Audit** Supabase service role key usage (admin only)
- **Monitor** Upstash for unusual activity