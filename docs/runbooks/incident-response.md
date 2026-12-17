# Incident Response Runbook

## Overview

This runbook defines the incident response process for the ERVION platform. All team members should be familiar with these procedures.

## Severity Levels

| Level | Definition | Response Time | Examples |
|-------|------------|---------------|----------|
| **SEV-1** | Critical: Service down, data loss, security breach | **Immediate** (15 min) | Production down, DB unavailable, auth broken, PII exposed |
| **SEV-2** | Major: Core feature broken, degraded performance | **30 minutes** | Enrollment failing, certificates not generating, slow API |
| **SEV-3** | Minor: Non-critical feature issue, UI bug | **4 hours** | Dashboard layout issue, minor validation bug |
| **SEV-4** | Low: Cosmetic, documentation, enhancement | **Next business day** | Typo, missing translation, feature request |

---

## Incident Response Process

### 1. Detection & Reporting

**Detection Sources:**
- Vercel/Supabase alerts (email, Slack)
- Uptime monitoring (UptimeRobot/Better Uptime)
- Sentry error spikes
- User reports (support email, GitHub issues)
- Team member observation

**Reporting:**
```
Create GitHub Issue with title: "INCIDENT: [SEV-X] Brief Description"
Labels: incident, sev-1/2/3/4
Assignee: On-call engineer
```

### 2. Triage (First 15 minutes)

**Incident Commander** (first responder):
1. Acknowledge incident in GitHub issue
2. Assess severity using table above
3. Create incident channel (Slack/Discord) or use GitHub issue comments
4. Notify stakeholders:
   - SEV-1: Project Owner + Build Coordinator + all engineers (immediate)
   - SEV-2: Build Coordinator + relevant engineer (within 30 min)
   - SEV-3/4: Relevant engineer (within 4 hours)

**Initial Assessment Checklist:**
- [ ] What is the user-facing impact?
- [ ] When did it start?
- [ ] Is it affecting all users or subset?
- [ ] Any recent deployments?
- [ ] Any infrastructure changes?
- [ ] Check Vercel status page
- [ ] Check Supabase status page

### 3. Investigation

**Parallel Investigation Tracks:**

#### Application Layer (Vercel)
```bash
# Check function logs
vercel logs <deployment-url> --token=$VERCEL_TOKEN

# Check function metrics
# Vercel Dashboard → Functions → Invocations, Errors, Duration

# Check recent deployments
vercel ls --prod --token=$VERCEL_TOKEN
```

#### Database Layer (Supabase)
```bash
# Check Supabase Dashboard → Logs → PostgreSQL
# Check Database → Reports → Query Performance
# Check Database → Reports → Locks
# Check Database → Backups → PITR status

# Connection pool status
# Supabase Dashboard → Settings → Database → Connection Pool
```

#### External Dependencies
- Upstash Redis: Check dashboard for errors/latency
- GitHub OAuth: Check GitHub status page
- Google OAuth: Check Google Cloud status
- Email provider: Check provider status

### 4. Mitigation & Resolution

**SEV-1 Immediate Actions (choose based on cause):**

| Cause | Mitigation |
|-------|------------|
| Bad deployment | Rollback code via Vercel (see rollback.md) |
| Bad config | Revert env var + redeploy (see rollback.md) |
| Database issue | PITR restore (see database-migration.md) |
| External dependency | Enable fallback / degrade gracefully |
| Security breach | Revoke compromised keys, rotate secrets |

**Resolution Verification:**
- [ ] Root cause identified
- [ ] Fix implemented and tested
- [ ] Deployed to production (with approval if SEV-1/2)
- [ ] Smoke tests passing
- [ ] Monitoring nominal for 30 minutes

### 5. Communication

**During Incident (SEV-1/2):**
- Update GitHub issue every 15 minutes
- Post to #incidents channel (if exists)
- Notify Project Owner at 30 min, 1 hour, then hourly

**Incident Update Template:**
```
🔄 **INCIDENT UPDATE** - <timestamp>

**Status**: Investigating / Mitigating / Resolving / Monitoring
**Impact**: <current user impact>
**Root Cause**: <if known>
**Actions Taken**: <what we've done>
**Next Steps**: <what's next>
**ETA**: <estimated resolution>
```

**Resolution Announcement:**
```
✅ **INCIDENT RESOLVED** - <timestamp>

**Duration**: <start> to <end> (<total>)
**Root Cause**: <summary>
**Fix**: <what was deployed>
**Impact**: <user-facing impact during incident>
**Follow-up**: <incident report link>
```

### 6. Post-Incident

**Within 24 hours:**
1. Create incident report in `docs/incidents/YYYY-MM-DD-incident-description.md`
2. Conduct blameless postmortem (async or meeting)
3. Identify action items with owners and due dates
4. Update runbooks if gaps found

**Incident Report Template:**
```markdown
# Incident Report: YYYY-MM-DD - Brief Description

## Summary
- **Date**: YYYY-MM-DD
- **Duration**: HH:MM - HH:MM (X hours)
- **Severity**: SEV-X
- **Status**: Resolved

## Impact
- Users affected: <number/%>
- Features impacted: <list>
- Data loss: Yes/No (details)

## Timeline
- HH:MM - Detection (how)
- HH:MM - Triage started
- HH:MM - Root cause identified
- HH:MM - Mitigation deployed
- HH:MM - Resolution verified

## Root Cause
<Detailed technical explanation>

## Resolution
<What fixed it>

## Action Items
- [ ] <Action> - @owner - Due: YYYY-MM-DD
- [ ] <Action> - @owner - Due: YYYY-MM-DD

## Lessons Learned
<What we learned, what to improve>
```

---

## Common Incident Scenarios

### Scenario 1: Vercel Deployment Failing
**Symptoms:** Build fails, functions timeout, 500 errors
**Investigation:**
1. Check Vercel build logs
2. Check function duration (60s limit)
3. Check memory usage (1024MB limit)
4. Verify environment variables

**Resolution:**
- Fix code/build issue → redeploy
- If timeout: optimize function, increase limit in vercel.json
- If memory: optimize code, increase limit in vercel.json

### Scenario 2: Supabase Database Unavailable
**Symptoms:** Connection errors, timeouts, PGRST errors
**Investigation:**
1. Check Supabase status page
2. Check connection pool usage (Dashboard → Settings → Database)
3. Check for long-running queries
4. Check disk space (Dashboard → Database → Backups)

**Resolution:**
- If Supabase outage: Wait for recovery, communicate
- If connection pool exhausted: Reduce pool size, fix connection leaks
- If disk full: Clean up, enable PITR, contact support
- If PITR needed: Follow database-migration.md PITR procedure

### Scenario 3: Authentication Broken
**Symptoms:** Login fails, signup fails, session errors, redirect loops
**Investigation:**
1. Check Supabase Auth logs (Dashboard → Auth → Logs)
2. Verify Site URL and Redirect URLs in Supabase Auth settings
3. Check middleware.ts for auth logic changes
4. Check cookie settings (secure, sameSite, domain)

**Resolution:**
- Fix redirect URLs in Supabase dashboard
- Fix middleware/auth logic → deploy
- Clear user cookies (instruct users if needed)

### Scenario 4: File Upload/Storage Failing
**Symptoms:** Resume upload fails, avatar upload fails, 403/400 errors
**Investigation:**
1. Check Supabase Storage logs
2. Verify bucket policies (RLS)
3. Check file size limits (50MB default)
4. Check MIME type restrictions

**Resolution:**
- Fix RLS policies on storage buckets
- Increase file size limit in Supabase dashboard
- Fix client-side validation

### Scenario 5: High Error Rate / Performance Degradation
**Symptoms:** Sentry spike, slow API responses, timeouts
**Investigation:**
1. Check Sentry for error patterns
2. Check Vercel function duration metrics
3. Check Supabase query performance
4. Check for N+1 queries, missing indexes

**Resolution:**
- Add missing indexes
- Optimize queries (use select, limit)
- Add caching (Upstash Redis)
- Increase function timeout/memory if needed

---

## Escalation Contacts

| Role | Contact | When to Escalate |
|------|---------|------------------|
| Build Coordinator | @build-coordinator | SEV-1, SEV-2, cross-team issues |
| Project Owner | @project-owner | SEV-1, production deployment approval, DB rollback |
| Database Engineer | @database-engineer | SEV-1 DB issues, migration problems |
| Security Reviewer | @security-reviewer | Security incidents, data breach |
| Vercel Support | support@vercel.com | Platform issues, billing, limits |
| Supabase Support | support@supabase.com | Platform issues, PITR, billing |

---

## Runbook Maintenance

- **Review**: Quarterly or after each SEV-1/2
- **Update**: When new failure modes discovered
- **Test**: Tabletop exercise quarterly
- **Owner**: DevOps Engineer

---

*Last Updated: 2026-12-17 | Owner: DevOps Engineer | Review: Quarterly*