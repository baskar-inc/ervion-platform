# Production Deployment Runbook

## Overview

This runbook covers the standard production deployment process, rollback procedures, and incident response for the ERVION platform.

---

## Pre-Deployment Checklist

### Code Quality Gates (Automated in CI)

- [ ] All tests pass (`pnpm run test`)
- [ ] Type checking passes (`pnpm run type-check`)
- [ ] Linting passes (`pnpm run lint`)
- [ ] Production build succeeds (`pnpm run build`)
- [ ] Database migrations tested against test database

### Infrastructure Readiness

- [ ] Vercel project configured and linked to `main` branch
- [ ] Supabase production project: `ervion-production` (ref: `ueouoggdjbgkkuhjtnxi`)
- [ ] Upstash Redis database active and accessible
- [ ] Domain `ervion.tech` DNS propagated and verified in Vercel
- [ ] SSL certificate provisioned (automatic via Vercel)
- [ ] Supabase Auth URLs updated to `https://ervion.tech`

### Secrets Configuration

- [ ] All GitHub repository secrets configured
- [ ] Vercel environment variables set for Production
- [ ] GitHub `production` environment configured with required reviewers

---

## Standard Deployment Process

### 1. Prepare Release

```bash
# Ensure on main branch
git checkout main
git pull origin main

# Verify local build
pnpm install --frozen-lockfile
pnpm run prisma:generate
pnpm run build

# Run full test suite
pnpm run test
pnpm run type-check
pnpm run lint
```

### 2. Create Release Commit (Optional)

```bash
# Tag the release
git tag -a v1.0.0 -m "Release v1.0.0 - Initial production release"
git push origin v1.0.0
```

### 3. Trigger Deployment

**Option A: Push to Main (Automatic)**

```bash
git push origin main
```

**Option B: Manual Workflow Dispatch**

1. Go to GitHub → Actions → **Production Deployment**
2. Click **Run workflow**
3. Select `main` branch, `production` environment
4. Click **Run workflow**

### 4. Approve Production Deployment

1. GitHub Actions workflow runs CI checks
2. **Production deployment job pauses** at `environment: production`
3. Go to **Actions → Workflow run → Review deployments**
4. Click **Approve** → **Approve and deploy**

### 5. Verify Deployment

**Automated (in workflow):**
- Health endpoint: `GET https://ervion.tech/api/health` → 200
- Homepage: `GET https://ervion.tech` → 200

**Manual Verification:**
- [ ] Homepage loads correctly
- [ ] Authentication works (login/signup)
- [ ] Course listing displays
- [ ] Internship listing displays
- [ ] Admin dashboard accessible (admin user)
- [ ] File upload works (resume upload)
- [ ] No console errors in browser DevTools

### 6. Post-Deployment

- [ ] Update deployment tracking (Notion, spreadsheet, or GitHub issue)
- [ ] Notify stakeholders if significant release
- [ ] Monitor error rates for 30 minutes (Sentry/Vercel logs)

---

## Rollback Procedures

### Scenario 1: Immediate Rollback (< 5 min after deploy)

**Via Vercel Dashboard (Fastest - ~30 seconds)**

1. Go to Vercel Dashboard → Project → **Deployments**
2. Find **previous successful production deployment**
3. Click **...** (three dots) → **Promote to Production**
4. Verify at `https://ervion.tech`

**Via GitHub Actions**

1. Go to Actions → **Production Deployment** workflow
2. Find last successful run
3. Click **Re-run jobs** → **Re-run all jobs**
4. Approve when prompted

### Scenario 2: Code Rollback (Revert Commit)

```bash
# Find commit to revert
git log --oneline -10

# Revert the problematic commit
git revert <commit-sha>
git push origin main

# This triggers new deployment with reverted code
```

### Scenario 3: Database Migration Rollback

**⚠️ Requires Project Owner Approval**

```bash
# 1. Identify migration to rollback
pnpm run prisma:migrate status

# 2. Create rollback migration (if needed)
# Supabase Dashboard → SQL Editor → Run rollback SQL

# 3. Or: Reset to specific migration (CAREFUL - data loss!)
# pnpm run prisma:migrate reset --to <migration-name>

# 4. Deploy reverted code
git push origin main
```

**Database Rollback Checklist:**
- [ ] Project Owner approval obtained
- [ ] Backup verified (Supabase PITR or manual)
- [ ] Rollback SQL tested in staging
- [ ] Data loss impact assessed
- [ ] Rollback executed
- [ ] Application verified post-rollback

---

## Incident Response

### Severity Levels

| Level | Definition | Response Time | Examples |
|-------|------------|---------------|----------|
| **SEV-1** | Platform down, data loss, security breach | **Immediate** | 5xx errors > 5%, auth broken, DB unavailable |
| **SEV-2** | Major feature broken, degraded performance | **< 30 min** | Course enrollment failing, slow API (>5s) |
| **SEV-3** | Minor issue, workaround exists | **< 4 hours** | UI bug, non-critical feature broken |
| **SEV-4** | Cosmetic, no user impact | **Next business day** | Typo, minor styling issue |

### SEV-1 Response Playbook

1. **Acknowledge** - Post in team channel: "🚨 SEV-1: [description]"
2. **Assess** - Check Vercel logs, Supabase status, Upstash status
3. **Mitigate** - Rollback if recent deploy caused issue
4. **Communicate** - Update status page / notify users if needed
5. **Resolve** - Fix root cause, deploy fix
6. **Postmortem** - Document within 48 hours

### Common Issues & Quick Fixes

| Symptom | Likely Cause | Quick Fix |
|---------|-------------|-----------|
| 500 errors on API routes | Supabase connection failed | Check `DATABASE_URL`, Supabase status |
| Auth redirects to localhost | `NEXT_PUBLIC_SITE_URL` wrong | Update in Vercel env vars, redeploy |
| Rate limit errors | Upstash paused/quota exceeded | Check Upstash dashboard, upgrade if needed |
| Build fails: Prisma client | Schema out of sync | Run `prisma generate` locally, commit lockfile |
| Preview deploy works, prod fails | Different env vars | Sync Vercel Production env vars |

### Key Contacts

| Role | Contact | Escalation |
|------|---------|------------|
| DevOps (You) | GitHub/Slack | Primary |
| Project Owner | [Configured] | Approval authority |
| Supabase Support | https://supabase.com/support | Database issues |
| Vercel Support | https://vercel.com/support | Deployment issues |
| Upstash Support | https://upstash.com/support | Redis issues |

---

## Monitoring Dashboard Links

| Service | Dashboard | Key Metrics |
|---------|-----------|-------------|
| Vercel | https://vercel.com/dashboard | Deployments, Functions, Analytics |
| Supabase | https://supabase.com/dashboard/project/ueouoggdjbgkkuhjtnxi | DB CPU, Connections, Auth, Storage |
| Upstash | https://console.upstash.com | Requests/day, Storage, Errors |
| GitHub Actions | https://github.com/ervion/ervion-platform/actions | Workflow runs, Duration, Failures |

---

## Backup & Recovery Verification

### Monthly Verification (Schedule: 1st of month)

- [ ] Supabase Point-in-Time Recovery: Test restore to new project
- [ ] Database backup: Verify `pg_dump` completes
- [ ] Vercel deployment: Verify rollback to previous works
- [ ] Document results in `docs/runbooks/backup-verification-log.md`

### Backup Locations

| Data | Backup Method | Retention | Recovery Time |
|------|---------------|-----------|---------------|
| PostgreSQL | Supabase PITR (automatic) | 7 days (free) | < 1 hour |
| PostgreSQL | Manual `pg_dump` (monthly) | 12 months | < 30 min |
| Supabase Storage | Manual download (quarterly) | 12 months | Manual |
| Vercel Deployments | Automatic (all deployments) | Unlimited | Instant |
| Git Repository | GitHub (automatic) | Unlimited | Instant |

---

## Change Log

| Date | Version | Author | Changes |
|------|---------|--------|---------|
| 2026-12-18 | 1.0 | DevOps Agent | Initial creation |