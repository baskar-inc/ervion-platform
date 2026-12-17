# Database Migration Runbook

## Overview

This runbook covers database migration procedures for the ERVION platform using Prisma Migrate with Supabase PostgreSQL.

## Migration Strategy

| Environment | Method | Approval |
|-------------|--------|----------|
| Local Development | `prisma migrate dev` | None |
| Preview (PR) | `prisma migrate deploy` (test DB) | Auto in CI |
| Production | `prisma migrate deploy` | **Project Owner** |

---

## Local Development

### Creating a Migration

```bash
# 1. Make schema changes in prisma/schema.prisma

# 2. Create and apply migration
pnpm run prisma:migrate dev --name descriptive_name

# Example:
pnpm run prisma:migrate dev --name add_certificate_expiry

# 3. Prisma generates:
# - prisma/migrations/20261217120000_add_certificate_expiry/migration.sql
# - Updates prisma/migrations/migration_lock.toml

# 4. Review generated SQL
cat prisma/migrations/20261217120000_add_certificate_expiry/migration.sql

# 5. Commit migration files
git add prisma/migrations/
git commit -m "chore(db): add certificate expiry field

Closes TASK-XXX"
```

### Applying Migrations (Team Members)

```bash
# Pull latest migrations
git pull origin main

# Apply pending migrations
pnpm run prisma:migrate dev

# Or if you want to apply without interactive prompt
pnpm run prisma:migrate deploy
```

### Resetting Local Database (Development Only)

```bash
# ⚠️ DESTROYS ALL LOCAL DATA
pnpm run prisma:migrate reset

# Or with specific seed
pnpm run prisma:migrate reset --force
```

---

## Preview Deployments (CI/CD)

### Automatic in PR Pipeline

The `db-migrate-test` job in `.github/workflows/ci.yml` runs:

```yaml
- name: Run migrations against test database
  run: pnpm run prisma:migrate deploy
  env:
    DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
```

**Requirements**:
- `TEST_DATABASE_URL` secret configured (separate test database)
- Migration must be reversible (no data loss)
- Runs only for PRs from same repository (not forks)

### Supabase Preview Branches (Alternative)

Supabase supports preview branches for database:

```bash
# Create preview branch (linked to PR)
supabase branch create preview-pr-123

# Get connection string for preview branch
supabase branch inspect preview-pr-123

# Use in CI for more realistic testing
```

---

## Production Deployment

### Pre-Deployment Checklist

- [ ] Migration created and tested locally
- [ ] Migration tested in preview (CI `db-migrate-test` passed)
- [ ] Migration reviewed by Database Engineer
- [ ] Migration reviewed by Build Coordinator
- [ ] **Project Owner approval** for production deployment
- [ ] Rollback plan documented
- [ ] Backup verified (PITR enabled)
- [ ] Maintenance window scheduled (if breaking change)

### Deployment Process

#### Option 1: Automatic via CI (Recommended)

1. Merge PR to `main` (after approvals)
2. GitHub Actions `deploy.yml` runs:
   - CI pipeline (including migration test)
   - **Production deployment requires manual approval**
3. After Project Owner approves:
   - Vercel builds and deploys
   - **Migration runs automatically** during build (if configured)

**To enable auto-migration in Vercel build**:

Add to `package.json` scripts:
```json
"build": "prisma migrate deploy && next build"
```

Or in `vercel.json`:
```json
{
  "buildCommand": "prisma migrate deploy && next build"
}
```

#### Option 2: Manual Migration (More Control)

```bash
# 1. Get production DATABASE_URL (pooled)
# From Vercel Dashboard → Settings → Environment Variables

# 2. Run migration manually
DATABASE_URL="postgresql://..." pnpm run prisma:migrate deploy

# 3. Verify migration
DATABASE_URL="postgresql://..." pnpm run prisma:migrate status

# 4. Deploy application code
vercel --prod --token=$VERCEL_TOKEN
```

#### Option 3: Supabase CLI (For Complex Migrations)

```bash
# For migrations requiring Supabase-specific features (RLS, functions, etc.)

# 1. Create migration file
supabase migration new descriptive_name

# 2. Edit generated SQL file
# supabase/migrations/20261217120000_descriptive_name.sql

# 3. Apply to local
supabase db reset

# 4. Push to production (requires linked project)
supabase db push

# 5. Or apply via Dashboard → SQL Editor
```

---

## Migration Types & Patterns

### Safe Migrations (No Downtime)

| Operation | Safe? | Notes |
|-----------|-------|-------|
| Add table | ✅ | No impact |
| Add column (nullable) | ✅ | Default NULL |
| Add column (with default) | ✅ | PostgreSQL 11+ fast default |
| Add index (concurrent) | ✅ | `CREATE INDEX CONCURRENTLY` |
| Drop index | ✅ | No impact |
| Rename column | ⚠️ | Requires code deploy coordination |
| Drop column | ⚠️ | Code must not reference first |

### Unsafe Migrations (Require Coordination)

| Operation | Risk | Mitigation |
|-----------|------|------------|
| Drop table | Data loss | Backup first, PITR |
| Drop column | Data loss | Backup first, code deploy first |
| Change column type | Lock/rewrite | Use `USING` clause, test |
| Add NOT NULL constraint | Lock | Add nullable → backfill → alter |
| Add FK constraint | Lock | `NOT VALID` → validate later |

### Multi-Step Migration Pattern (For Breaking Changes)

**Example: Rename column `email` → `email_address`**

```bash
# Step 1: Add new column (safe)
pnpm run prisma:migrate dev --name add_email_address_column
# Migration: ALTER TABLE users ADD COLUMN email_address TEXT;

# Step 2: Deploy code that writes to BOTH columns
# Server Actions: write to email AND email_address

# Step 3: Backfill data (can be separate migration or script)
pnpm run prisma:migrate dev --name backfill_email_address
# Migration: UPDATE users SET email_address = email;

# Step 4: Deploy code that READS from new column
# Switch queries to email_address

# Step 5: Drop old column (unsafe - coordinate)
pnpm run prisma:migrate dev --name drop_email_column
# Migration: ALTER TABLE users DROP COLUMN email;
```

---

## RLS Policy Migrations

RLS policies are managed via **raw SQL**, not Prisma.

### Creating RLS Migration

```bash
# 1. Create Supabase migration (not Prisma)
supabase migration new rls_<table_name>_policies

# 2. Edit generated file
# supabase/migrations/20261217120000_rls_users_policies.sql
```

```sql
-- supabase/migrations/20261217120000_rls_users_policies.sql

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins manage all users" ON users
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  );

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON users TO authenticated;
GRANT ALL ON users TO service_role;
```

### Applying RLS Migrations

```bash
# Local
supabase db reset

# Production (via Dashboard or CLI)
supabase db push
# Or copy-paste into Supabase Dashboard → SQL Editor
```

---

## Migration Verification

### Pre-Deploy Verification

```bash
# 1. Check migration status
pnpm run prisma:migrate status

# 2. Validate migration SQL
cat prisma/migrations/*/migration.sql

# 3. Dry run (development)
pnpm run prisma:migrate dev --dry-run

# 4. Test on staging/preview
# CI runs this automatically
```

### Post-Deploy Verification

```bash
# 1. Verify migration applied
pnpm run prisma:migrate status

# 2. Check table structure
# Supabase Dashboard → Table Editor

# 3. Run application smoke tests
curl -f https://ervion.vercel.app/api/health

# 4. Test affected features
# - If new table: create/read via UI
# - If modified column: update via UI
# - If RLS: test auth scenarios
```

---

## Rollback Procedures

### ⚠️ Requires Project Owner Approval

### Method 1: Compensating Migration (Preferred)

```bash
# 1. Create rollback migration
pnpm run prisma:migrate dev --name rollback_<original_migration_name>

# 2. Edit generated migration to reverse changes
# Example reverse:
# DROP TABLE new_table;
# ALTER TABLE users DROP COLUMN new_column;

# 3. Test on staging

# 4. Deploy to production (same process as forward)
```

### Method 2: Supabase PITR (Point-in-Time Recovery)

**Use when**: Data corruption, irreversible migration, emergency

```bash
# 1. Go to Supabase Dashboard → Database → Backups
# 2. Click "Point in Time Recovery"
# 3. Select timestamp before migration
# 4. Click "Restore" → Creates new branch
# 5. Verify restored branch
# 6. Update Vercel DATABASE_URL to new branch
# 7. Redeploy application
# 8. Once stable, delete old branch
```

### Method 3: Manual SQL (Last Resort)

```sql
-- Only if you have backup table or know exact reverse
-- Example:
ALTER TABLE users DROP COLUMN IF EXISTS bad_column;

-- Or restore from backup:
INSERT INTO users SELECT * FROM users_backup_20261217;
```

---

## Monitoring & Alerting

### Migration Metrics to Watch

| Metric | Normal | Alert Threshold |
|--------|--------|-----------------|
| Migration duration | < 30s | > 60s |
| Table lock time | < 1s | > 5s |
| DB CPU during migration | < 50% | > 80% |
| Connection count | < 50 | > 80 |
| Error rate post-migration | 0% | > 0.1% |

### Supabase Dashboard Checks

- Database → Reports → Query Performance
- Database → Reports → Locks
- Logs → PostgreSQL Logs (during migration)

---

## Troubleshooting

### Migration Fails in CI

**Error**: `P3009: migrate deploy failed`

```bash
# 1. Check CI logs for exact error
# 2. Common causes:
#    - Migration not reversible (data loss)
#    - Lock timeout
#    - FK constraint violation
#    - Type mismatch

# 3. Fix migration locally
pnpm run prisma:migrate dev --name fix_<issue>

# 4. Push fix, CI re-runs
```

### Migration Stuck/Lock Timeout

```sql
-- Check for locks
SELECT * FROM pg_locks WHERE NOT granted;

-- Kill blocking process (if safe)
SELECT pg_terminate_backend(<pid>);

-- Retry migration
```

### Migration Applied But App Broken

1. **Immediate**: Rollback code via Vercel promote
2. **Assess**: Is it migration issue or code issue?
3. **If migration**: Follow rollback procedures
4. **If code**: Fix code, redeploy

### Drift Detection

```bash
# Detect schema drift
pnpm run prisma:migrate status

# If drift detected:
# 1. prisma db pull (to see actual schema)
# 2. Create migration to sync
# 3. Or fix drift source (manual DB changes)
```

---

## Migration Checklist Template

For each migration PR, include:

```markdown
## Migration Checklist

- [ ] Migration created with `prisma migrate dev --name <descriptive_name>`
- [ ] Migration SQL reviewed
- [ ] Tested locally (`pnpm run prisma:migrate dev`)
- [ ] Tested in preview (CI `db-migrate-test` passes)
- [ ] No breaking changes OR breaking change documented
- [ ] Rollback plan documented
- [ ] RLS policies updated (if schema change affects RLS)
- [ ] Database Engineer reviewed
- [ ] Build Coordinator approved
- [ ] Project Owner approved (for production)
```

---

## Related Runbooks

- [Deployment](../runbooks/deployment.md)
- [Rollback](../runbooks/rollback.md)
- [Backup Restore](../runbooks/backup-restore.md)

---

*Last Updated: 2026-12-17 | Owner: DevOps Engineer + Database Engineer | Review: Before each migration*