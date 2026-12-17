# Supabase Maintenance Runbook

## Overview

This runbook covers routine maintenance tasks for the Supabase PostgreSQL database, Auth, Storage, and Realtime services used by the ERVION platform.

## Maintenance Windows

| Task | Frequency | Window | Downtime |
|------|-----------|--------|----------|
| Vacuum/Analyze | Weekly | Sun 03:00-05:00 UTC | None (autovacuum) |
| Index Rebuild | Monthly | Sun 03:00-05:00 UTC | Minimal (CONCURRENTLY) |
| Statistics Update | Weekly | Sun 03:00-05:00 UTC | None |
| Extension Updates | Quarterly | Scheduled | Brief (if needed) |
| Major Version Upgrade | Annually | Planned | ~30-60 min |
| Auth Config Review | Monthly | Business hours | None |
| Storage Cleanup | Quarterly | Business hours | None |
| Log Retention Check | Monthly | Business hours | None |

---

## Routine Maintenance Procedures

### 1. Vacuum & Analyze (Automatic + Manual)

**Autovacuum** (enabled by default on Supabase):
- Runs automatically based on tuple changes
- Check status: `SELECT * FROM pg_stat_progress_vacuum;`

**Manual Vacuum** (if needed for bloat):
```sql
-- Check table bloat
SELECT schemaname, tablename, 
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - pg_relation_size(schemaname||'.'||tablename)) AS bloat
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY bloat DESC;

-- Vacuum specific table (non-blocking)
VACUUM (ANALYZE, VERBOSE) users;
VACUUM (ANALYZE, VERBOSE) enrollments;
VACUUM (ANALYZE, VERBOSE) certificates;

-- Full vacuum (requires exclusive lock - avoid in production)
-- VACUUM FULL users; -- ONLY during maintenance window
```

**Supabase Dashboard:** Database → Maintenance → Vacuum

---

### 2. Index Maintenance

**Check Index Usage:**
```sql
-- Unused indexes (candidates for removal)
SELECT schemaname, tablename, indexname, idx_scan
FROM pg_stat_user_indexes
WHERE idx_scan = 0 AND schemaname = 'public'
ORDER BY pg_relation_size(indexrelid) DESC;

-- Index size
SELECT indexrelname, pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY size DESC;

-- Missing indexes (from query plans)
-- Check Supabase Dashboard → Database → Advisors → Index Advisor
```

**Rebuild Bloated Indexes (CONCURRENTLY - no lock):**
```sql
-- Rebuild specific index
REINDEX INDEX CONCURRENTLY idx_enrollments_user_id_course_id;

-- Rebuild all indexes on table (PostgreSQL 12+)
REINDEX TABLE CONCURRENTLY users;
```

**Create Missing Indexes (from Advisor):**
```sql
-- Example: Add index suggested by advisor
CREATE INDEX CONCURRENTLY idx_applications_student_id_status 
ON applications (student_id, status);
```

---

### 3. Statistics Update

**Update Planner Statistics:**
```sql
-- Update all tables
ANALYZE;

-- Update specific table
ANALYZE users;
ANALYZE courses;
ANALYZE enrollments;
```

**Check Statistics Freshness:**
```sql
-- Last analyze time
SELECT relname, last_analyze, last_autoanalyze 
FROM pg_stat_user_tables 
WHERE schemaname = 'public'
ORDER BY last_analyze DESC NULLS LAST;
```

---

### 4. Connection Pool Management (PgBouncer)

**Current Config (Supabase Dashboard → Settings → Database):**
- Pool Mode: Transaction (recommended)
- Default Pool Size: 20
- Max Client Connections: 100

**Monitor Pool Usage:**
```sql
-- Current connections
SELECT * FROM pg_stat_activity WHERE state = 'active';

-- Pool stats (via Supabase Dashboard → Database → Connection Pool)
-- Or via API
```

**Adjust Pool Size:**
```bash
# If connection errors: Increase pool size
# If high memory: Decrease pool size
# Dashboard → Settings → Database → Connection Pool → Edit
```

---

### 5. Database Size Monitoring

**Check Disk Usage:**
```sql
-- Total database size
SELECT pg_size_pretty(pg_database_size(current_database()));

-- Table sizes
SELECT schemaname, tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size,
  pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) AS table_size,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - pg_relation_size(schemaname||'.'||tablename)) AS index_size
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY total_size DESC;

-- Free tier limit: 500MB
-- Alert at 400MB (80%)
```

**Cleanup Strategies:**
```sql
-- Remove expired sessions (if using custom sessions table)
DELETE FROM user_sessions WHERE expires_at < NOW() - INTERVAL '30 days';

-- Archive old audit logs
-- Move to separate table or export to cold storage

-- Clean up storage (Supabase Storage)
-- Dashboard → Storage → List files → Delete old/unreferenced
```

---

### 6. Extension Management

**Current Extensions:**
```sql
SELECT * FROM pg_extension;
```

| Extension | Purpose | Version |
|-----------|---------|---------|
| `uuid-ossp` | UUID generation | 1.1 |
| `pgcrypto` | Cryptographic functions | 1.3 |
| `pg_trgm` | Trigram matching (search) | 1.6 |
| `btree_gin` | GIN indexes on btree types | 1.3 |
| `pg_stat_statements` | Query statistics | 1.10 |

**Update Extensions (Quarterly):**
```sql
-- Check for updates
ALTER EXTENSION pg_stat_statements UPDATE;

-- List available versions
SELECT * FROM pg_available_extensions WHERE installed_version IS NOT NULL;
```

---

## Auth Maintenance

### 1. User Management

**Review Inactive Users (Monthly):**
```sql
-- Users never logged in after 30 days
SELECT id, email, created_at, last_sign_in_at
FROM auth.users
WHERE last_sign_in_at IS NULL 
  AND created_at < NOW() - INTERVAL '30 days';

-- Users inactive > 90 days
SELECT id, email, last_sign_in_at
FROM auth.users
WHERE last_sign_in_at < NOW() - INTERVAL '90 days';
```

**Action:** Send re-engagement email, then consider anonymization

---

### 2. Auth Configuration Review (Monthly)

**Checklist:**
- [ ] **Site URL**: `https://ervion.tech` (Dashboard → Auth → Settings)
- [ ] **Redirect URLs**: 
  - `https://ervion.tech/auth/callback`
  - `https://ervion.tech/login`
  - `https://ervion.tech/dashboard`
- [ ] **Providers Enabled**: Email, Google, GitHub
- [ ] **Email Templates**: Updated for branding
- [ ] **Password Requirements**: Min 8 chars, complexity
- [ ] **Session Timeout**: 24 hours (adjust if needed)
- [ ] **MFA**: Enabled for admins (if implemented)
- [ ] **Rate Limits**: Configured (Dashboard → Auth → Rate Limits)

---

### 3. Email Template Maintenance

**Templates to Review (Dashboard → Auth → Email Templates):**
1. **Confirm Signup** - Welcome + verify email
2. **Reset Password** - Secure reset link
3. **Magic Link** - Passwordless login
4. **Invite User** - Admin invites (if used)
5. **Email Change** - Confirm new email

**Verify:** Links use `https://ervion.tech`, branding consistent, no broken variables

---

## Storage Maintenance

### 1. Bucket Configuration

**Current Buckets:**
| Bucket | Public | RLS | Max File Size | Use Case |
|--------|--------|-----|---------------|----------|
| `internship-resumes` | No | Yes | 10MB | Student resume uploads |
| `avatars` | Yes | Yes | 5MB | User profile pictures |

**RLS Policies (Verify Quarterly):**
```sql
-- internship-resumes: Students can upload own, admins can view all
-- avatars: Public read, users can upload own
```

---

### 2. Storage Cleanup (Quarterly)

**Find Orphaned Files:**
```bash
# Via Supabase CLI
supabase storage ls internship-resumes --all
supabase storage ls avatars --all

# Cross-reference with database
# Files in storage but no DB reference = orphaned
```

**Cleanup Old Files:**
```sql
-- Find resumes for deleted applications
SELECT r.file_path FROM storage.objects r
LEFT JOIN applications a ON a.resume_path = r.name
WHERE r.bucket_id = 'internship-resumes' AND a.id IS NULL;
```

**Delete Orphaned (Carefully):**
```bash
# Via Dashboard or CLI - verify first!
supabase storage rm internship-resumes <file-path>
```

---

### 3. Storage Metrics

**Monitor (Monthly):**
- Total storage used (Dashboard → Storage → Usage)
- File count per bucket
- Bandwidth usage (Dashboard → Reports → Bandwidth)
- **Free tier limit:** 2GB bandwidth, 50MB file storage

---

## Realtime Maintenance

### 1. Channel Management

**Active Channels:**
```sql
-- Check realtime publication
SELECT * FROM pg_publication WHERE pubname = 'supabase_realtime';

-- Tables in publication
SELECT * FROM pg_publication_tables WHERE pubname = 'supabase_realtime';
```

**Current Publications (Expected):**
- `notifications` (for real-time notifications)
- `enrollments` (for live enrollment updates)
- `applications` (for application status updates)

---

### 2. Realtime Performance

**Monitor:**
- Dashboard → Realtime → Messages/sec
- Dashboard → Realtime → Active channels
- Dashboard → Realtime → Connections

**Optimize:**
- Limit published columns: `ALTER PUBLICATION supabase_realtime SET TABLE notifications (id, user_id, type, payload, created_at);`
- Use filters on client side

---

## Security Maintenance

### 1. RLS Policy Audit (Monthly)

**Check All Tables Have RLS:**
```sql
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY rowsecurity, tablename;
```

**Verify Policies:**
```sql
-- All policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

**Required Policies per Table:**
| Table | Policies |
|-------|----------|
| `users` | Select own, Update own, Admin all |
| `profiles` | Select own, Update own, Admin all |
| `courses` | Select published (all), Admin manage |
| `enrollments` | Select own, Admin all |
| `certificates` | Select own, Admin all |
| `internships` | Select published (all), Admin manage |
| `applications` | Select own, Company view own, Admin all |
| `assessments` | Select enrolled, Admin manage |
| `assessment_attempts` | Select own, Admin all |

---

### 2. API Keys Rotation (Quarterly)

**Keys to Rotate:**
- Supabase Service Role Key (Vercel env: `SUPABASE_SERVICE_ROLE_KEY`)
- Supabase Anon Key (Vercel env: `NEXT_PUBLIC_SUPABASE_ANON_KEY`) - rarely needed
- Upstash Redis tokens

**Procedure:**
1. Generate new key in Supabase Dashboard → Settings → API
2. Update in Vercel Dashboard → Environment Variables
3. Redeploy production
4. Verify application works
5. Revoke old key

---

### 3. Audit Logs Review (Monthly)

**Check:**
- Supabase Dashboard → Logs → Audit Logs
- Look for: Failed logins, permission changes, schema changes, large exports
- Export for compliance if needed

---

## Performance Maintenance

### 1. Slow Query Analysis (Weekly)

**Check pg_stat_statements:**
```sql
-- Top 10 slowest queries by mean time
SELECT query, calls, mean_exec_time, total_exec_time, rows
FROM pg_stat_statements
WHERE query NOT LIKE '%pg_stat_statements%'
ORDER BY mean_exec_time DESC
LIMIT 10;

-- Top 10 by total time (impact)
SELECT query, calls, mean_exec_time, total_exec_time
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;
```

**Action:** Add indexes, rewrite queries, add caching

---

### 2. Cache Hit Ratio (Weekly)

```sql
-- Buffer cache hit ratio
SELECT 
  'buffer' AS type,
  round(100 * blks_hit / (blks_hit + blks_read), 2) AS hit_ratio
FROM pg_stat_database
WHERE datname = current_database();

-- Index cache hit ratio
SELECT 
  'index' AS type,
  round(100 * idx_blks_hit / (idx_blks_hit + idx_blks_read), 2) AS hit_ratio
FROM pg_statio_user_indexes
WHERE schemaname = 'public';
```

**Target:** > 99% buffer, > 95% index

---

### 3. Lock Monitoring (Continuous)

```sql
-- Current locks
SELECT pid, mode, granted, query_start, state, query
FROM pg_locks l
JOIN pg_stat_activity a ON a.pid = l.pid
WHERE NOT granted OR mode LIKE '%Exclusive%';

-- Blocking queries
SELECT blocked_locks.pid AS blocked_pid,
       blocked_activity.query AS blocked_query,
       blocking_locks.pid AS blocking_pid,
       blocking_activity.query AS blocking_query
FROM pg_locks blocked_locks
JOIN pg_stat_activity blocked_activity ON blocked_activity.pid = blocked_locks.pid
JOIN pg_locks blocking_locks ON blocking_locks.locktype = blocked_locks.locktype
  AND blocking_locks.database = blocked_locks.database
  AND blocking_locks.relation = blocked_locks.relation
  AND blocking_locks.page = blocked_locks.page
  AND blocking_locks.tuple = blocked_locks.tuple
  AND blocking_locks.pid != blocked_locks.pid
JOIN pg_stat_activity blocking_activity ON blocking_activity.pid = blocking_locks.pid
WHERE NOT blocked_locks.granted;
```

---

## Major Version Upgrade (Annual)

### Pre-Upgrade Checklist

- [ ] Review Supabase changelog for breaking changes
- [ ] Test upgrade on staging branch
- [ ] Verify all extensions compatible
- [ ] Check application compatibility (Prisma, drivers)
- [ ] Schedule maintenance window (30-60 min downtime)
- [ ] Notify users (email, in-app banner)
- [ ] Verify PITR enabled
- [ ] Take manual snapshot before upgrade

### Upgrade Procedure

```bash
# Via Supabase Dashboard:
# Settings → Database → PostgreSQL Version → Upgrade

# Or via CLI (if available):
supabase projects upgrade-db --project-ref <ref> --version 16
```

### Post-Upgrade Verification

- [ ] All tables accessible
- [ ] Migrations apply cleanly
- [ ] Application smoke tests pass
- [ ] Performance baseline normal
- [ ] Extensions functional
- [ ] Realtime working
- [ ] Auth working

---

## Monitoring Dashboard Links

| Service | Dashboard |
|---------|-----------|
| Database Overview | https://supabase.com/dashboard/project/<ref>/database |
| Backups/PITR | https://supabase.com/dashboard/project/<ref>/database/backups |
| Connection Pool | https://supabase.com/dashboard/project/<ref>/settings/database |
| Auth Settings | https://supabase.com/dashboard/project/<ref>/auth/settings |
| Auth Users | https://supabase.com/dashboard/project/<ref>/auth/users |
| Storage | https://supabase.com/dashboard/project/<ref>/storage |
| Realtime | https://supabase.com/dashboard/project/<ref>/realtime |
| Logs | https://supabase.com/dashboard/project/<ref>/logs |
| Reports | https://supabase.com/dashboard/project/<ref>/reports |
| API Settings | https://supabase.com/dashboard/project/<ref>/settings/api |

---

## Maintenance Checklist Template

```markdown
# Maintenance Checklist - YYYY-MM-DD

## Pre-Maintenance
- [ ] Maintenance window announced
- [ ] PITR verified enabled
- [ ] Current backup verified
- [ ] Team notified

## Database
- [ ] Vacuum/Analyze completed
- [ ] Index usage reviewed
- [ ] Bloat checked (< 20%)
- [ ] Statistics updated
- [ ] Connection pool healthy
- [ ] Disk usage < 80% (400MB/500MB)
- [ ] Slow queries reviewed
- [ ] Cache hit ratios > 99%/95%
- [ ] No long-running locks

## Auth
- [ ] Site URL correct
- [ ] Redirect URLs correct
- [ ] Providers configured
- [ ] Email templates current
- [ ] Rate limits appropriate
- [ ] Inactive users reviewed

## Storage
- [ ] Bucket policies verified
- [ ] Orphaned files cleaned
- [ ] Usage within limits
- [ ] Bandwidth normal

## Security
- [ ] All tables have RLS
- [ ] Policies correct per table
- [ ] API keys rotated (quarterly)
- [ ] Audit logs reviewed

## Realtime
- [ ] Publications correct
- [ ] Performance normal
- [ ] Channel count reasonable

## Post-Maintenance
- [ ] Smoke tests pass
- [ ] Monitoring nominal
- [ ] Team notified complete
- [ ] Issues documented
```

---

## Related Runbooks

- [Database Migration](../runbooks/database-migration.md)
- [Backup Restore](../runbooks/backup-restore.md)
- [Incident Response](../runbooks/incident-response.md)
- [Deployment](../runbooks/deployment.md)

---

*Last Updated: 2026-12-17 | Owner: DevOps Engineer + Database Engineer | Review: Monthly*