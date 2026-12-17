# Supabase Production Migration Checklist

## Pre-Production Setup

### 1. Create Supabase Production Project

- [ ] Create new project at https://supabase.com/dashboard
  - Project name: `ervion-production`
  - Region: `us-east-1` (or closest to users)
  - Database password: **Generate strong password, store in 1Password**
  - Pricing plan: **Free tier** (upgrade when needed)
- [ ] Note Project Ref (e.g., `abcdefghijklmnop`)
- [ ] Note Project URL: `https://<ref>.supabase.co`
- [ ] Enable **Point-in-Time Recovery** (Database → Backups → PITR → Enable)

### 2. Link Local to Production

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref <project-ref>

# Verify link
supabase status
```

### 3. Configure Auth (Dashboard → Authentication → Settings)

**Site URL:**
- [ ] `https://ervion.tech`

**Redirect URLs:**
- [ ] `https://ervion.tech/auth/callback`
- [ ] `https://ervion.tech/login`
- [ ] `https://ervion.tech/dashboard`
- [ ] `https://ervion.tech/` (root for magic links)

**Providers:**
- [ ] **Email** - Enabled
  - [ ] Confirm email: Enabled
  - [ ] Secure email change: Enabled
- [ ] **Google** - Enabled
  - [ ] Client ID: `****.apps.googleusercontent.com`
  - [ ] Client Secret: `****` (store in 1Password)
  - [ ] Authorized redirect: `https://<ref>.supabase.co/auth/v1/callback`
- [ ] **GitHub** - Enabled
  - [ ] Client ID: `****`
  - [ ] Client Secret: `****` (store in 1Password)
  - [ ] Authorization callback: `https://<ref>.supabase.co/auth/v1/callback`

**Email Templates (Customize):**
- [ ] Confirm signup
- [ ] Reset password
- [ ] Magic link
- [ ] Invite user (if used)
- [ ] Email change confirmation

**Rate Limits (Dashboard → Auth → Rate Limits):**
- [ ] Sign up: 10/hour/IP
- [ ] Sign in: 20/hour/IP
- [ ] Password reset: 5/hour/IP
- [ ] Email send: 30/hour/IP

### 4. Configure Storage (Dashboard → Storage)

**Bucket: `internship-resumes`**
- [ ] Public: **No**
- [ ] File size limit: **10MB**
- [ ] Allowed MIME types: `application/pdf`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
- [ ] RLS Policies:
  - [ ] `SELECT`: Students can view own, companies view applied, admins all
  - [ ] `INSERT`: Students can upload own
  - [ ] `UPDATE`: Students can update own
  - [ ] `DELETE`: Students can delete own, admins all

**Bucket: `avatars`**
- [ ] Public: **Yes**
- [ ] File size limit: **5MB**
- [ ] Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`
- [ ] RLS Policies:
  - [ ] `SELECT`: Public read (or authenticated)
  - [ ] `INSERT`: Users can upload own
  - [ ] `UPDATE`: Users can update own
  - [ ] `DELETE`: Users can delete own

### 5. Configure Database

**Extensions (Enable via Dashboard → Database → Extensions or SQL):**
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";
```

**Connection Pool (Dashboard → Settings → Database):**
- [ ] Pool Mode: **Transaction** (recommended for serverless)
- [ ] Pool Size: **20** (adjust based on usage)
- [ ] Max Connections: **100**

**Realtime (Dashboard → Realtime → Publications):**
- [ ] Enable for: `notifications`, `enrollments`, `applications`
- [ ] Publication name: `supabase_realtime`

---

## Migration Execution

### 1. Push Migrations to Production

```bash
# Option A: Supabase CLI (recommended for RLS, functions)
supabase db push

# Option B: Prisma Migrate (for Prisma-managed tables)
DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true" \
  pnpm run prisma:migrate deploy

# Option C: Manual via Dashboard SQL Editor
# Copy migration SQL from supabase/migrations/ and run in order
```

### 2. Verify Migration

```bash
# Check migration status
supabase migration list

# Or via Prisma
DATABASE_URL="..." pnpm run prisma:migrate status

# Verify tables
psql "postgresql://..." -c "\dt public.*"

# Verify RLS
psql "postgresql://..." -c "SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname='public';"

# Verify policies
psql "postgresql://..." -c "SELECT * FROM pg_policies WHERE schemaname='public';"
```

### 3. Seed Initial Data

```bash
# Run seed file
psql "postgresql://..." -f supabase/seed.sql

# Verify seed data
psql "postgresql://..." -c "
  SELECT 'categories' as table, count(*) FROM course_categories
  UNION ALL SELECT 'skills', count(*) FROM skills
  UNION ALL SELECT 'templates', count(*) FROM certificate_templates;
"
```

---

## Post-Migration Verification

### 1. Application Connectivity

- [ ] Test connection from local: `pnpm run dev` with production env vars
- [ ] Test connection from Vercel Preview deployment
- [ ] Verify Prisma Client generates correctly

### 2. Auth Flow Testing

- [ ] **Email Signup**: Register → Check email → Confirm → Login
- [ ] **Google OAuth**: Login with Google → Redirect to dashboard
- [ ] **GitHub OAuth**: Login with GitHub → Redirect to dashboard
- [ ] **Password Reset**: Request → Email → Reset → Login
- [ ] **Magic Link**: Request → Email → Click → Login
- [ ] **Session Persistence**: Refresh page → Still logged in
- [ ] **Logout**: Click logout → Redirected to login

### 3. Database Operations Testing

- [ ] **Courses**: Create, read, update, delete (admin)
- [ ] **Enrollments**: Student enroll, progress tracking, complete
- [ ] **Certificates**: Generate, verify, download PDF
- [ ] **Internships**: Create (company), list, apply (student)
- [ ] **Applications**: Submit, update status, upload resume
- [ ] **Assessments**: Create, take, grade, certificate
- [ ] **RLS Verification**: 
  - [ ] Student cannot see other students' enrollments
  - [ ] Company cannot see other companies' internships
  - [ ] Admin can see all

### 4. Storage Testing

- [ ] **Avatar Upload**: Upload image → Display in profile
- [ ] **Resume Upload**: Upload PDF → Download from application
- [ ] **File Size Limits**: Test 11MB resume → Rejected
- [ ] **File Type Limits**: Test .exe → Rejected
- [ ] **RLS**: Student cannot download other's resume

### 5. Realtime Testing

- [ ] **Notifications**: Trigger notification → Real-time update
- [ ] **Enrollment Updates**: Admin updates status → Student sees live
- [ ] **Application Status**: Company updates → Student sees live

### 6. Performance Baseline

- [ ] **Query Performance**: Dashboard → Reports → Query Performance
- [ ] **Connection Pool**: Dashboard → Database → Connection Pool
- [ ] **API Latency**: Vercel Functions → Duration p95 < 500ms
- [ ] **Cold Starts**: First request < 2s

---

## Environment Variables (Vercel Dashboard)

### Required for Production

| Variable | Source | Example |
|----------|--------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Settings → API | `https://abcdefghijklmnop.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Settings → API | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard → Settings → API | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `DATABASE_URL` | Supabase Dashboard → Settings → Database → Connection Pooling | `postgresql://postgres.abcdefghijklmnop:[password]@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true` |
| `NEXT_PUBLIC_SITE_URL` | Fixed | `https://ervion.tech` |
| `UPSTASH_REDIS_REST_URL` | Upstash Console | `https://us1-****.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Console | `****` |
| `NEXT_PUBLIC_SUPABASE_STORAGE_URL` | Derived | `https://abcdefghijklmnop.supabase.co/storage/v1` |

### Optional / Future

| Variable | Purpose |
|----------|---------|
| `SENTRY_DSN` | Error tracking |
| `RESEND_API_KEY` | Transactional emails |
| `STRIPE_SECRET_KEY` | Payments (future) |
| `GOOGLE_ANALYTICS_ID` | Analytics |

---

## DNS & SSL Configuration

### 1. Add Domain to Vercel

- [ ] Vercel Dashboard → Project → Settings → Domains
- [ ] Add `ervion.tech`
- [ ] Add `www.ervion.tech` (redirect to apex)
- [ ] Vercel provides nameservers or DNS records

### 2. Configure DNS (at Domain Registrar)

**Option A: Nameservers (Recommended)**
- [ ] Set nameservers to Vercel's:
  - `ns1.vercel-dns.com`
  - `ns2.vercel-dns.com`

**Option B: DNS Records**
- [ ] Type: `CNAME`, Name: `@`, Value: `cname.vercel-dns.com`
- [ ] Type: `CNAME`, Name: `www`, Value: `cname.vercel-dns.com`

### 3. SSL Verification

- [ ] Vercel automatically provisions SSL (Let's Encrypt)
- [ ] Verify: `https://ervion.tech` shows valid certificate
- [ ] Enable **HSTS** in Vercel Dashboard → Settings → Security

---

## Monitoring & Alerts Setup

### 1. Vercel Analytics & Speed Insights

- [ ] Dashboard → Project → Analytics → Enable
- [ ] Dashboard → Project → Speed Insights → Enable

### 2. Supabase Monitoring

- [ ] Database → Reports → Enable all
- [ ] Logs → Configure retention (7 days free)
- [ ] Set up alerts:
  - [ ] CPU > 80%
  - [ ] Connections > 80
  - [ ] Disk > 80%
  - [ ] PITR disabled

### 3. Uptime Monitoring (UptimeRobot / Better Uptime)

- [ ] Monitor: `https://ervion.tech/api/health`
- [ ] Interval: 1 minute
- [ ] Alert contacts: Team email/Slack

### 4. Error Tracking (Sentry - Optional)

- [ ] Create Sentry project
- [ ] Add `SENTRY_DSN` to Vercel env vars
- [ ] Configure source maps upload in CI

---

## Go-Live Checklist

### Final Verification (Day of Launch)

- [ ] All migrations applied successfully
- [ ] Seed data loaded
- [ ] Auth flows working end-to-end
- [ ] Storage uploads working
- [ ] Realtime working
- [ ] Vercel production deployment successful
- [ ] DNS propagated (check `dig ervion.tech`)
- [ ] SSL certificate valid
- [ ] Health endpoint responding: `https://ervion.tech/api/health`
- [ ] Smoke tests passing (homepage, login, dashboard)
- [ ] Monitoring alerts configured
- [ ] Team notified of go-live
- [ ] Rollback plan confirmed (last known good deployment URL)

### Post-Launch (First 24 Hours)

- [ ] Monitor Vercel Functions: Errors, latency
- [ ] Monitor Supabase: Connections, query performance, disk
- [ ] Monitor Sentry: Error rate
- [ ] Monitor Uptime: 100% uptime
- [ ] Verify user signups working
- [ ] Check logs for any anomalies

---

## Rollback Plan

If critical issues within 1 hour of launch:

1. **Code Rollback**: Vercel Dashboard → Deployments → Promote previous
2. **Config Rollback**: Revert Vercel env vars → Redeploy
3. **Database Rollback**: Supabase PITR to pre-launch timestamp (see database-migration.md)
4. **Full Rollback**: All of above + DNS if needed

**Rollback Decision Maker:** Project Owner

---

## Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| DevOps Engineer | | | |
| Database Engineer | | | |
| Backend Engineer | | | |
| Build Coordinator | | | |
| **Project Owner** | | | **Required for Production** |

---

*Checklist Version: 1.0 | Last Updated: 2026-12-17*