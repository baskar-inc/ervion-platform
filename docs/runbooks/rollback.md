# Rollback Runbook

## Overview

This runbook covers rollback procedures for the ERVION platform. Rollbacks are categorized by scope and severity.

## Rollback Types

| Type | Scope | Trigger | Approval |
|------|-------|---------|----------|
| **Code Rollback** | Application code only | Bug in new deployment | Build Coordinator |
| **Config Rollback** | Environment variables | Bad config deployed | Build Coordinator |
| **Database Rollback** | Schema + data | Bad migration | **Project Owner** |
| **Full Rollback** | Code + DB + Config | SEV-1 incident | **Project Owner** |

---

## Code Rollback (Vercel)

### Via Vercel Dashboard (Fastest)

1. Go to [Vercel Dashboard](https://vercel.com/dashboard) → Project → Deployments
2. Filter by "Production" deployments
3. Find last known good deployment (green checkmark)
4. Click "..." menu → "Promote to Production"
5. Confirm promotion
6. Verify at `https://ervion.vercel.app`

**Time**: ~1-2 minutes

### Via Vercel CLI

```bash
# List production deployments
vercel ls --prod --token=$VERCEL_TOKEN

# Promote specific deployment
vercel promote <deployment-url> --prod --token=$VERCEL_TOKEN

# Or rollback (alias)
vercel rollback <deployment-url> --prod --token=$VERCEL_TOKEN
```

### Via Git Revert (If code fix needed)

```bash
# Find merge commit to revert
git log --oneline -20

# Revert merge commit (preserves history)
git revert -m 1 <merge-commit-sha>

# Push revert (triggers new production deployment)
git push origin main
```

**Time**: ~5-10 minutes (waits for CI + deploy)

---

## Config Rollback (Environment Variables)

### Vercel Environment Variables

1. Go to Vercel Dashboard → Project → Settings → Environment Variables
2. Find the problematic variable
3. Click "..." → "Edit" → Restore previous value
4. Save
5. **Redeploy**: Go to Deployments → "..." on latest → "Redeploy"

**Note**: Env var changes require redeployment to take effect.

### GitHub Actions Secrets

1. Go to Repository → Settings → Secrets and variables → Actions
2. Update the secret value
3. Next deployment will use new value

---

## Database Rollback

### ⚠️ CRITICAL: Requires Project Owner Approval

Database rollbacks can cause **data loss**. Never proceed without explicit approval.

### Prerequisites

- [ ] Project Owner written approval (GitHub issue comment or Slack/email)
- [ ] Backup verified (see Backup Restore runbook)
- [ ] Migration rollback script tested on staging
- [ ] Team notified of maintenance window

### Method 1: Prisma Migrate Rollback (If migration is reversible)

```bash
# Check migration history
pnpm run prisma:migrate status

# Rollback last migration (development only!)
# ⚠️ DO NOT USE IN PRODUCTION - prisma migrate reset destroys data
pnpm run prisma:migrate reset

# For production: Create compensating migration
# 1. Create new migration that reverses changes
pnpm run prisma:migrate dev --name rollback_<previous_migration_name>

# 2. Edit generated migration to reverse operations
# 3. Test on staging
# 4. Deploy to production via CI
```

### Method 2: Supabase Point-in-Time Recovery (PITR)

**Best for**: Accidental data corruption, bad migration with data loss

1. Go to Supabase Dashboard → Database → Backups
2. Click "Point in Time Recovery"
3. Select timestamp **before** the bad migration
4. Click "Restore" → Creates new database branch
5. Verify restored data
6. Switch application to restored branch:
   - Update `DATABASE_URL` in Vercel to new branch connection string
   - Redeploy application
7. Once verified, delete old branch

**Time**: 10-30 minutes depending on DB size

### Method 3: Manual SQL Rollback (If PITR not available)

```sql
-- Example: Rollback a column addition
ALTER TABLE users DROP COLUMN IF EXISTS new_column;

-- Example: Rollback a table creation
DROP TABLE IF EXISTS new_table;

-- Example: Restore data from backup table
INSERT INTO users (id, email, ...)
SELECT id, email, ... FROM users_backup_20261217;
```

**Requirements**:
- Backup table created before migration
- Tested on staging first
- Transaction wrapper for atomicity

---

## Full Rollback (Code + Database)

### Scenario: SEV-1 incident requiring complete revert

### Procedure

1. **Code Rollback** (2 min):
   - Promote last good Vercel deployment
   - Verify application loads

2. **Database Assessment** (5 min):
   - Check if migration was applied
   - If migration applied: Decide on DB rollback method
   - If no migration: Code rollback sufficient

3. **Database Rollback** (if needed):
   - Use PITR (preferred) or compensating migration
   - Update `DATABASE_URL` to restored branch
   - Redeploy application

4. **Verification** (5 min):
   - Run smoke tests
   - Check critical user flows
   - Monitor error rates

5. **Communication**:
   - Notify Project Owner
   - Update status page
   - Document in incident report

---

## Verification After Rollback

### Automated Checks

```bash
# Run against rolled-back URL
curl -f https://ervion.vercel.app/api/health
curl -f https://ervion.vercel.app
```

### Manual Checks

- [ ] Homepage loads
- [ ] Authentication works
- [ ] Key user flows (course enrollment, internship application)
- [ ] Admin dashboard accessible
- [ ] No console errors
- [ ] Sentry error rate normal
- [ ] Vercel function metrics normal

---

## Rollback Decision Matrix

| Situation | Recommended Action |
|-----------|-------------------|
| Minor UI bug | Code rollback via Vercel promote |
| API error (no DB change) | Code rollback via Vercel promote |
| Bad env var | Config rollback + redeploy |
| Migration error (no data loss) | Compensating migration + code rollback |
| Migration error (data loss) | PITR restore + code rollback |
| SEV-1 (unknown cause) | Full rollback (code + DB via PITR) |
| Security vulnerability | Immediate rollback + patch deploy |

---

## Communication Templates

### Rollback Initiated
```
⚠️ **ROLLBACK INITIATED** - <timestamp>

**Type**: Code / Config / Database / Full
**Reason**: <brief description>
**Initiated by**: <name>
**Target**: <deployment/timestamp to rollback to>
**ETA**: <estimated completion>
**Impact**: <user-facing impact during rollback>
```

### Rollback Complete
```
✅ **ROLLBACK COMPLETE** - <timestamp>

**Type**: Code / Config / Database / Full
**Rolled back to**: <deployment URL / PITR timestamp>
**Verification**: <smoke test results>
**Next steps**: <investigation / fix / redeploy plan>
**Owner**: <person responsible for fix>
```

---

## Post-Rollback Actions

1. **Create incident report** in `docs/security/incidents/` or `docs/incidents/`
2. **Root cause analysis** within 24 hours
3. **Fix development** on feature branch
4. **Re-deploy** with fix after review
5. **Update runbook** if procedure gaps found

---

## Related Runbooks

- [Deployment](../runbooks/deployment.md)
- [Database Migration](../runbooks/database-migration.md)
- [Backup Restore](../runbooks/backup-restore.md)
- [Security Incident](../runbooks/security-incident.md)

---

*Last Updated: 2026-12-17 | Owner: DevOps Engineer | Review: Quarterly*