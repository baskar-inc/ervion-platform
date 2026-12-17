# Deployment Runbook

## Overview

This runbook covers standard deployment procedures for the ERVION platform across all environments.

## Environments

| Environment | URL | Trigger | Approval |
|-------------|-----|---------|----------|
| Development | `http://localhost:3000` | Local `pnpm dev` | None |
| Preview | `https://ervion-git-<branch>-<org>.vercel.app` | PR opened/updated | None (auto) |
| Production | `https://ervion.vercel.app` | Merge to `main` | **Project Owner required** |

---

## Standard Deployment Flow

### 1. Feature Development

```bash
# Create feature branch
git checkout -b feature/TASK-XXX-description

# Develop, test locally
pnpm run dev
pnpm test
pnpm run type-check
pnpm run lint

# Commit with conventional commits
git add .
git commit -m "feat(scope): description

Closes TASK-XXX"

# Push and create PR
git push origin feature/TASK-XXX-description
# Create PR via GitHub UI or CLI
```

### 2. Preview Deployment (Automatic)

**Trigger**: PR opened/synchronized (non-draft)

**Process** (GitHub Actions `preview.yml`):
1. CI pipeline runs (lint, type-check, test, build)
2. If CI passes → Deploy to Vercel Preview
3. Comment added to PR with preview URL
4. Smoke tests run against preview URL

**Verification**:
- [ ] Preview URL accessible
- [ ] Homepage loads (200)
- [ ] No console errors
- [ ] Auth flow works (if testing)

### 3. Production Deployment (Manual Approval)

**Trigger**: Merge to `main` (after PR approved)

**Process** (GitHub Actions `deploy.yml`):
1. **Approval Gate**: GitHub Environment `production` requires Project Owner approval
2. CI pipeline re-runs (must pass)
3. Deploy to Vercel Production
4. Smoke tests run against production URL
5. Deployment record created in workflow summary

**Verification**:
- [ ] Production URL accessible
- [ ] Homepage loads (200)
- [ ] Health endpoint responds
- [ ] Auth callback works
- [ ] No error spike in Sentry/Vercel

---

## Deployment Commands (Manual/CLI)

### Vercel CLI

```bash
# Login
vercel login

# Link project (first time)
vercel link

# Deploy preview
vercel --token=$VERCEL_TOKEN

# Deploy production
vercel --prod --token=$VERCEL_TOKEN

# List deployments
vercel ls

# Promote preview to production
vercel promote <deployment-url> --token=$VERCEL_TOKEN

# Rollback
vercel rollback <deployment-url> --token=$VERCEL_TOKEN
```

### GitHub CLI (for approvals)

```bash
# Check workflow runs
gh run list --workflow=deploy.yml

# Watch deployment
gh run watch <run-id>

# Approve production deployment (if you're a reviewer)
gh api -X POST repos/ervion/platform/environments/production/deployment-branch-policies \
  -f name=main
```

---

## Pre-Deployment Checklist

### Before Creating PR
- [ ] All tests pass locally
- [ ] Type check passes
- [ ] Lint passes
- [ ] Build succeeds locally
- [ ] Database migrations created (if schema changes)
- [ ] Environment variables documented in `.env.example`

### Before Merging PR
- [ ] CI pipeline passes (all jobs green)
- [ ] Preview deployment tested
- [ ] Code reviewed by Build + 1 specialist
- [ ] Security Reviewer approved (if security-relevant)
- [ ] QA Engineer verified (if feature)
- [ ] Documentation updated
- [ ] No `[skip ci]` unless emergency

### Before Production Deploy
- [ ] Project Owner approves via GitHub Environment
- [ ] All pre-merge checks passed
- [ ] Rollback plan confirmed
- [ ] Monitoring alerts acknowledged
- [ ] Team notified of deployment window

---

## Rollback Procedures

### Quick Rollback (Vercel Dashboard)
1. Go to Vercel Dashboard → Project → Deployments
2. Find last known good deployment
2. Click "..." → "Promote to Production"
3. Verify production URL

### CLI Rollback
```bash
# List recent deployments
vercel ls --prod

# Rollback to specific deployment
vercel rollback <deployment-url> --prod --token=$VERCEL_TOKEN
```

### Git Rollback (if code issue)
```bash
# Revert merge commit
git revert -m 1 <merge-commit-sha>

# Push revert (triggers new production deploy)
git push origin main
```

### Database Rollback
**⚠️ Requires Project Owner approval**

See `docs/runbooks/database-migration.md` for migration rollback procedures.

---

## Deployment Verification

### Smoke Tests (Automated)

Run against deployed URL:
```bash
# Homepage
curl -f https://ervion.vercel.app || exit 1

# Health endpoint
curl -f https://ervion.vercel.app/api/health || exit 1

# Auth callback
curl -f https://ervion.vercel.app/api/auth/callback || exit 1
```

### Manual Verification Checklist

- [ ] Homepage loads correctly
- [ ] Navigation works
- [ ] Authentication flow (signup, login, logout)
- [ ] Protected routes redirect correctly
- [ ] Admin dashboard accessible (admin only)
- [ ] Course listing loads
- [ ] Internship listing loads
- [ ] No console errors
- [ ] Vercel Analytics receiving events
- [ ] Sentry not showing new errors

### Post-Deployment Monitoring (First 30 min)

- [ ] Vercel Functions dashboard: No errors, normal latency
- [ ] Supabase Dashboard: Normal query performance, no connection spikes
- [ ] Sentry: No new error spikes
- [ ] GitHub Actions: Deployment workflow completed successfully

---

## Emergency Procedures

### Deployment Stuck/Failing

1. Check GitHub Actions logs for failure reason
2. If CI failure: Fix code, push new commit
3. If Vercel failure: Check Vercel build logs
4. If timeout: Check function duration limits

### Production Down (SEV-1)

1. **Immediate**: Rollback to last known good deployment (Vercel dashboard)
2. **Notify**: Project Owner + Build Coordinator
3. **Investigate**: Check Vercel status, Supabase status, logs
4. **Communicate**: Update status page / team
5. **Root Cause**: Document in incident report

### Bad Migration Deployed

1. **Do not** rollback code only (DB schema mismatch)
2. Follow `docs/runbooks/database-migration.md` for migration rollback
3. Coordinate code + DB rollback together
4. Project Owner approval required for DB rollback

---

## Deployment Windows

| Day | Window | Notes |
|-----|--------|-------|
| Monday-Thursday | 10:00-16:00 UTC | Preferred |
| Friday | 10:00-14:00 UTC | Avoid late deploys |
| Weekend | Emergency only | Project Owner approval |
| Holidays | Emergency only | Project Owner approval |

---

## Communication

### Deployment Announcement Template

```
🚀 **Production Deployment** - <date> <time> UTC

**Commit**: <sha> (<branch>)
**Changes**: <brief summary>
**Deployed by**: <name>
**Rollback**: <last-good-deployment-url>

**Verification**: Smoke tests passing, monitoring nominal.
```

### Rollback Announcement Template

```
⚠️ **Production Rollback** - <date> <time> UTC

**Reason**: <brief reason>
**Rolled back to**: <deployment-url>
**Impact**: <user-facing impact>
**Next steps**: <investigation plan>
```

---

## Related Runbooks

- [Rollback](../runbooks/rollback.md)
- [Database Migration](../runbooks/database-migration.md)
- [Backup Restore](../runbooks/backup-restore.md)
- [Security Incident](../runbooks/security-incident.md)

---

*Last Updated: 2026-12-17 | Owner: DevOps Engineer | Review: Before each production deploy*