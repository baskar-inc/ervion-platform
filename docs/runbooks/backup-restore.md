# Backup & Restore Runbook

## Overview

This runbook covers backup strategies, verification procedures, and restore operations for the ERVION platform's Supabase PostgreSQL database.

## Backup Strategy

### Supabase Automatic Backups (Managed)

| Backup Type | Frequency | Retention | Recovery Point Objective (RPO) |
|-------------|-----------|-----------|--------------------------------|
| **Point-in-Time Recovery (PITR)** | Continuous (WAL archiving) | 7 days (free tier) / 30 days (pro) | < 1 second |
| **Daily Snapshots** | Daily at 04:00 UTC | 7 days (free tier) / 30 days (pro) | 24 hours |
| **Weekly Snapshots** | Weekly | 4 weeks (pro only) | 1 week |

**Free Tier Limits (Supabase):**
- PITR: 7 days retention
- Daily snapshots: 7 days retention
- No weekly snapshots
- No manual backup downloads

**Production Tier (When Upgraded):**
- PITR: 30 days retention
- Daily snapshots: 30 days retention
- Weekly snapshots: 4 weeks
- Manual backup download available

### Application-Level Backups (Supplementary)

| Data | Method | Frequency | Location |
|------|--------|-----------|----------|
| Database schema | `prisma migrate status` output | On each migration | Git (migration files) |
| Seed/reference data | `supabase/seed.sql` | Version controlled | Git |
| User uploads (Storage) | Supabase Storage replication | Manual/on-demand | Supabase Storage |
| Environment config | `.env.example` + Vercel env export | On change | Git + Vercel |

---

## Backup Verification Schedule

### Automated Verification (CI/CD)

```yaml
# In .github/workflows/ci.yml (add to db-migrate-test job)
- name: Verify backup integrity
  run: |
    # Check PITR is enabled
    curl -s "https://api.supabase.com/v1/projects/$SUPABASE_PROJECT_ID/backups" \
      -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" | jq '.pitr_enabled'
```

### Manual Verification (Monthly)

**Checklist - Run on 1st of each month:**

- [ ] **PITR Status**: Supabase Dashboard → Database → Backups → "Point in Time Recovery" shows "Enabled"
- [ ] **Latest Snapshot**: Verify daily snapshot exists for yesterday
- [ ] **Snapshot Size**: Reasonable (not 0 bytes, not unexpectedly large)
- [ ] **Restore Test**: Perform test restore to new branch (see Test Restore Procedure)
- [ ] **Retention Policy**: Confirm retention matches tier (7 days free / 30 days pro)
- [ ] **WAL Archiving**: Check `pg_stat_archiver` shows recent activity

**Test Restore Procedure (Monthly):**

```bash
# 1. Go to Supabase Dashboard → Database → Backups
# 2. Click "Point in Time Recovery"
# 3. Select timestamp: 24 hours ago
# 4. Click "Restore" → Creates new branch (e.g., `pitr-restore-20261217`)
# 5. Wait for branch to be ready (5-15 min)
# 6. Get connection string for new branch
# 7. Run verification queries:
psql "postgresql://..." -c "
  SELECT count(*) FROM users;
  SELECT count(*) FROM courses;
  SELECT count(*) FROM enrollments;
  SELECT count(*) FROM certificates;
  SELECT count(*) FROM internships;
  SELECT count(*) FROM applications;
"
# 8. Verify row counts match production (within expected range)
# 9. Delete test branch after verification
```

**Record Results:**
- Date: YYYY-MM-DD
- Restore time: X minutes
- Row counts verified: Yes/No
- Issues found: None / <details>
- Signed off by: @devops-engineer

---

## Restore Procedures

### Scenario 1: Point-in-Time Recovery (PITR) - Preferred

**Use when:** Accidental data deletion, corruption, bad migration, ransomware
**RPO:** < 1 second
**RTO:** 10-30 minutes

**Procedure:**

1. **Determine restore timestamp**
   - Identify exact time before incident
   - Use `pg_wal` LSN if precise, otherwise timestamp

2. **Initiate PITR restore**
   ```
   Supabase Dashboard → Database → Backups → Point in Time Recovery
   Select timestamp → Click "Restore"
   ```
   Creates new database branch (e.g., `pitr-restore-20261217-143000`)

3. **Verify restored branch**
   ```bash
   # Get connection string from branch details
   # Run verification queries
   psql "$RESTORED_BRANCH_URL" -f verify-restore.sql
   ```
   
   **verify-restore.sql:**
   ```sql
   -- Core table counts
   SELECT 'users' AS table, count(*) FROM users
   UNION ALL SELECT 'courses', count(*) FROM courses
   UNION ALL SELECT 'enrollments', count(*) FROM enrollments
   UNION ALL SELECT 'certificates', count(*) FROM certificates
   UNION ALL SELECT 'internships', count(*) FROM internships
   UNION ALL SELECT 'applications', count(*) FROM applications;
   
   -- Check recent data
   SELECT max(created_at) FROM users;
   SELECT max(created_at) FROM certificates;
   
   -- Check RLS policies
   SELECT schemaname, tablename, policyname FROM pg_policies WHERE schemaname = 'public';
   ```

4. **Switch application to restored branch**
   ```
   Vercel Dashboard → Settings → Environment Variables
   Update DATABASE_URL to restored branch connection string (pooled)
   Save → Redeploy latest production deployment
   ```

5. **Verify production**
   - Run smoke tests
   - Check critical user flows
   - Monitor error rates for 30 minutes

6. **Cleanup**
   - After 24 hours stable: Delete old corrupted branch
   - Keep restored branch as new primary

### Scenario 2: Daily Snapshot Restore

**Use when:** PITR not available (beyond retention), entire cluster failure
**RPO:** Up to 24 hours
**RTO:** 30-60 minutes

**Procedure:**

1. **Identify snapshot**
   ```
   Supabase Dashboard → Database → Backups → Daily Snapshots
   Select most recent clean snapshot
   ```

2. **Restore snapshot**
   - Click "Restore" → Creates new branch
   - Wait for completion

3. **Follow steps 3-6 from PITR procedure**

### Scenario 3: Schema-Only Restore (Migration Rollback)

**Use when:** Bad migration deployed, schema corruption, no data loss
**RPO:** 0 (code-defined)
**RTO:** 10-20 minutes

**Procedure:**
See `docs/runbooks/database-migration.md` → Rollback Procedures → Method 1: Compensating Migration

### Scenario 4: Full Disaster Recovery (Region Outage)

**Use when:** Entire Supabase region unavailable
**RPO:** Depends on replication setup
**RTO:** Hours (requires manual intervention)

**Procedure:**
1. Contact Supabase support immediately
2. If cross-region replica exists: Promote replica
3. If no replica: Restore from latest snapshot to new region
4. Update all connection strings (Vercel, local, CI)
5. Redeploy application

---

## Backup Configuration

### Enable PITR (If Not Enabled)

```bash
# Via Supabase CLI (requires linked project)
supabase projects enable-pitr --project-ref <project-ref>

# Or via Dashboard:
# Database → Backups → Point in Time Recovery → Enable
```

### Configure Backup Retention (Pro Tier Only)

```bash
# Via API (requires Pro plan)
curl -X PATCH "https://api.supabase.com/v1/projects/$PROJECT_ID/backups" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"pitr_retention_days": 30, "daily_snapshot_retention_days": 30}'
```

### Export Schema for Version Control

```bash
# Run after each migration
pg_dump --schema-only --no-owner --no-privileges \
  "postgresql://..." > docs/backups/schema-$(date +%Y%m%d).sql

# Commit to git (optional, migrations already track this)
git add docs/backups/
git commit -m "chore(backup): schema snapshot $(date +%Y%m%d)"
```

---

## Monitoring & Alerting

### Backup Health Checks

| Check | Frequency | Alert If |
|-------|-----------|----------|
| PITR enabled | Continuous (CI) | Disabled |
| Latest snapshot age | Daily (cron) | > 26 hours |
| Snapshot size | Daily (cron) | < 1MB or > 10x normal |
| WAL archiver lag | Continuous (Supabase) | > 5 minutes |
| Restore test | Monthly | Failed or > 30 min |

### Alert Configuration (Supabase Dashboard)

```
Database → Backups → Alerts:
☑ PITR disabled
☑ Snapshot failed
☑ Snapshot age > 26 hours
☑ WAL archiver lag > 5 min
```

---

## Cost Considerations

### Free Tier (Current)
- PITR: 7 days (included)
- Daily snapshots: 7 days (included)
- Storage: Included in 500MB DB limit
- **Cost: $0**

### Pro Tier (Future)
- PITR: 30 days (~$10/month additional)
- Daily snapshots: 30 days (included)
- Weekly snapshots: 4 weeks (included)
- Manual backup download: Included
- **Cost: ~$25/month base + backup storage**

### Cost Optimization
- Monitor DB size (Dashboard → Database → Backups → Size)
- Clean up unused indexes/tables
- Archive old data to cold storage if needed
- Consider read replicas for reporting queries

---

## Runbook Testing

### Quarterly Drill

**Scenario:** "Accidental `DELETE FROM users WHERE role = 'STUDENT'` at 14:30 UTC"

**Steps:**
1. Simulate in staging (create test data, run delete)
2. Initiate PITR restore to 14:29 UTC
3. Verify all test users restored
4. Measure RTO
5. Document results

**Success Criteria:**
- RTO < 30 minutes
- Zero data loss (RPO < 1 second)
- Application functional after switch

---

## Related Runbooks

- [Database Migration](../runbooks/database-migration.md)
- [Rollback](../runbooks/rollback.md)
- [Incident Response](../runbooks/incident-response.md)
- [Supabase Maintenance](../runbooks/supabase-maintenance.md)

---

*Last Updated: 2026-12-17 | Owner: DevOps Engineer + Database Engineer | Review: Monthly (verification), Quarterly (full)*