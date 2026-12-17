# Environment Variable Checklist

## Overview

This document lists all environment variables required for the ERVION platform across all environments (Development, Preview, Production).

## Variable Categories

| Prefix | Scope | Description |
|--------|-------|-------------|
| `NEXT_PUBLIC_` | Client + Server | Exposed to browser, safe for public consumption |
| (no prefix) | Server Only | Secrets, never exposed to client |

---

## Required Variables

### Core Application

| Variable | Environment | Required | Description | Example |
|----------|-------------|----------|-------------|---------|
| `NEXT_PUBLIC_SITE_URL` | All | ✅ | Canonical site URL for callbacks, emails, sitemaps | `https://ervion.tech` |
| `NODE_ENV` | All | ✅ | Runtime environment | `development` / `production` |

### Supabase (Database + Auth + Storage)

| Variable | Environment | Required | Description | Source |
|----------|-------------|----------|-------------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | All | ✅ | Supabase project REST API URL | Dashboard → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | All | ✅ | Anonymous public key (client-safe) | Dashboard → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | All | ✅ | Service role key (server-only, admin) | Dashboard → Settings → API |
| `DATABASE_URL` | All | ✅ | Pooled PostgreSQL connection string | Dashboard → Settings → Database → Connection Pooling |
| `NEXT_PUBLIC_SUPABASE_STORAGE_URL` | All | ✅ | Storage REST endpoint | Derived: `${NEXT_PUBLIC_SUPABASE_URL}/storage/v1` |

**DATABASE_URL Format (Pooled - Required for Serverless):**
```
postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true
```

**Direct Connection (for migrations only):**
```
postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres
```

### Upstash Redis (Rate Limiting + Caching)

| Variable | Environment | Required | Description | Source |
|----------|-------------|----------|-------------|--------|
| `UPSTASH_REDIS_REST_URL` | All | ✅ | Upstash Redis REST endpoint | Upstash Console → Details |
| `UPSTASH_REDIS_REST_TOKEN` | All | ✅ | Upstash Redis REST token | Upstash Console → Details |

### Authentication Providers

| Variable | Environment | Required | Description | Source |
|----------|-------------|----------|-------------|--------|
| `GOOGLE_CLIENT_ID` | All | ✅ | Google OAuth Client ID | Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | All | ✅ | Google OAuth Client Secret | Google Cloud Console |
| `GITHUB_CLIENT_ID` | All | ✅ | GitHub OAuth Client ID | GitHub Developer Settings |
| `GITHUB_CLIENT_SECRET` | All | ✅ | GitHub OAuth Client Secret | GitHub Developer Settings |

**OAuth Redirect URIs (Configure in Provider Consoles):**
- Google: `https://<supabase-ref>.supabase.co/auth/v1/callback`
- GitHub: `https://<supabase-ref>.supabase.co/auth/v1/callback`

---

## Optional / Future Variables

### Email (Resend / SendGrid / Nodemailer)

| Variable | Environment | Required | Description |
|----------|-------------|----------|-------------|
| `RESEND_API_KEY` | Prod/Staging | ❌ | Resend API key for transactional emails |
| `EMAIL_FROM` | Prod/Staging | ❌ | Sender email address | `noreply@ervion.tech` |
| `EMAIL_REPLY_TO` | Prod/Staging | ❌ | Reply-to address | `support@ervion.tech` |

### Payments (Stripe - Future)

| Variable | Environment | Required | Description |
|----------|-------------|----------|-------------|
| `STRIPE_SECRET_KEY` | Prod | ❌ | Stripe secret key (server) |
| `STRIPE_PUBLISHABLE_KEY` | Prod | ❌ | Stripe publishable key (client) |
| `STRIPE_WEBHOOK_SECRET` | Prod | ❌ | Stripe webhook signing secret |

### Analytics & Monitoring

| Variable | Environment | Required | Description |
|----------|-------------|----------|-------------|
| `SENTRY_DSN` | Prod | ❌ | Sentry error tracking DSN |
| `NEXT_PUBLIC_GA_ID` | Prod | ❌ | Google Analytics Measurement ID |
| `VERCEL_ANALYTICS_ID` | Prod | ❌ | Vercel Analytics (auto-configured) |

### Feature Flags

| Variable | Environment | Required | Description |
|----------|-------------|----------|-------------|
| `NEXT_PUBLIC_ENABLE_INTERNSHIPS` | All | ❌ | Enable internship features | `true` |
| `NEXT_PUBLIC_ENABLE_CERTIFICATES` | All | ❌ | Enable certificate features | `true` |
| `NEXT_PUBLIC_ENABLE_ASSESSMENTS` | All | ❌ | Enable assessment features | `true` |

### Development Only

| Variable | Environment | Required | Description |
|----------|-------------|----------|-------------|
| `NEXT_PUBLIC_MOCK_AUTH` | Dev | ❌ | Mock authentication for UI dev | `false` |
| `SEED_DATABASE` | Dev | ❌ | Auto-seed database on startup | `false` |

---

## Environment-Specific Values

### Development (Local `.env.local`)

```bash
# Core
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NODE_ENV=development

# Supabase (Use local Supabase or separate dev project)
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
DATABASE_URL=postgresql://postgres:postgres@localhost:54322/postgres
NEXT_PUBLIC_SUPABASE_STORAGE_URL=http://localhost:54321/storage/v1

# Upstash (Use free tier or local Redis)
UPSTASH_REDIS_REST_URL=http://localhost:8079
UPSTASH_REDIS_REST_TOKEN=local-token

# OAuth (Use dev credentials)
GOOGLE_CLIENT_ID=dev-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=dev-secret
GITHUB_CLIENT_ID=dev-github-id
GITHUB_CLIENT_SECRET=dev-github-secret

# Optional
NEXT_PUBLIC_MOCK_AUTH=false
SEED_DATABASE=true
```

### Preview (Vercel Preview Deployments)

**Inherits from Production** but with:
- `NEXT_PUBLIC_SITE_URL` = Preview deployment URL (auto-set by Vercel)
- Separate Supabase project recommended (Supabase Preview Branches)
- Separate Upstash database recommended

### Production (Vercel Production)

```bash
# Core
NEXT_PUBLIC_SITE_URL=https://ervion.tech
NODE_ENV=production

# Supabase Production Project
NEXT_PUBLIC_SUPABASE_URL=https://<prod-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<prod-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<prod-service-role-key>
DATABASE_URL=postgresql://postgres.<prod-ref>:<password>@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true
NEXT_PUBLIC_SUPABASE_STORAGE_URL=https://<prod-ref>.supabase.co/storage/v1

# Upstash Production
UPSTASH_REDIS_REST_URL=https://<prod-id>.upstash.io
UPSTASH_REDIS_REST_TOKEN=<prod-token>

# OAuth Production Credentials
GOOGLE_CLIENT_ID=<prod-google-client-id>
GOOGLE_CLIENT_SECRET=<prod-google-secret>
GITHUB_CLIENT_ID=<prod-github-client-id>
GITHUB_CLIENT_SECRET=<prod-github-secret>

# Optional (when enabled)
SENTRY_DSN=<sentry-dsn>
RESEND_API_KEY=<resend-key>
EMAIL_FROM=noreply@ervion.tech
```

---

## Configuration Locations

### Local Development

| Location | File | Committed |
|----------|------|-----------|
| Template | `.env.example` | ✅ Yes |
| Actual Values | `.env.local` | ❌ No (gitignored) |

### Vercel (Preview & Production)

**Dashboard → Project → Settings → Environment Variables**

| Environment | Variable Scope |
|-------------|----------------|
| Production | All required + optional |
| Preview | All required (can use separate values) |
| Development | Not configured (local only) |

**Required Vercel Environments:**
- `production` - Main branch deployments
- `preview` - PR deployments
- `development` - Not used (local only)

### GitHub Actions (CI/CD)

**Repository → Settings → Secrets and variables → Actions**

| Secret | Used In | Description |
|--------|---------|-------------|
| `VERCEL_TOKEN` | `deploy-preview`, `deploy-production` | Vercel CLI token |
| `VERCEL_ORG_ID` | `deploy-preview`, `deploy-production` | Vercel organization ID |
| `VERCEL_PROJECT_ID` | `deploy-preview`, `deploy-production` | Vercel project ID |
| `TEST_DATABASE_URL` | `db-migrate-test` | Test database for migration testing |
| `NEXT_PUBLIC_SUPABASE_URL` | `lint-and-test`, `build-verification` | Test Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `lint-and-test`, `build-verification` | Test anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | `lint-and-test`, `build-verification` | Test service role key |
| `UPSTASH_REDIS_REST_URL` | `lint-and-test`, `build-verification` | Test Redis URL |
| `UPSTASH_REDIS_REST_TOKEN` | `lint-and-test`, `build-verification` | Test Redis token |

### Supabase Dashboard

**Dashboard → Project → Settings → API / Database / Auth**

| Setting | Location |
|---------|----------|
| Project URL | Settings → API |
| Anon Key | Settings → API |
| Service Role Key | Settings → API |
| Database Password | Settings → Database |
| Connection Pool String | Settings → Database → Connection Pooling |
| OAuth Providers | Authentication → Providers |
| Site URL | Authentication → URL Configuration |
| Redirect URLs | Authentication → URL Configuration |

---

## Validation Checklist

### Pre-Commit (Local)

- [ ] `.env.example` updated with any new variables
- [ ] `.env.local` has all required variables for local dev
- [ ] No secrets committed to git

### PR Review

- [ ] New variables documented in `.env.example`
- [ ] New variables added to Vercel Preview environment
- [ ] New variables added to GitHub Actions secrets (if needed for CI)
- [ ] No `NEXT_PUBLIC_` variables contain secrets

### Production Deploy

- [ ] All required variables configured in Vercel Production
- [ ] All required variables configured in GitHub Actions secrets
- [ ] Supabase production project configured
- [ ] Upstash production database configured
- [ ] OAuth production credentials configured
- [ ] Optional variables configured (Sentry, Resend, etc.)
- [ ] Variables verified in Vercel deployment logs (build succeeds)

### Post-Deploy Verification

- [ ] Health endpoint returns 200
- [ ] Auth flows work (signup, login, OAuth)
- [ ] Database queries execute
- [ ] Redis rate limiting works
- [ ] File uploads work
- [ ] No "undefined" env variable errors in logs

---

## Security Notes

### DO NOT Commit
- `.env.local`
- `.env.production`
- Any file with actual secret values

### DO Commit
- `.env.example` (template with placeholder values)
- This checklist document

### Rotation Schedule

| Variable | Rotation Frequency | Process |
|----------|-------------------|---------|
| `SUPABASE_SERVICE_ROLE_KEY` | Quarterly | Supabase Dashboard → Regenerate → Update Vercel/GitHub → Redeploy |
| `UPSTASH_REDIS_REST_TOKEN` | Quarterly | Upstash Console → Regenerate → Update Vercel/GitHub → Redeploy |
| `GOOGLE_CLIENT_SECRET` | Quarterly | Google Cloud → Regenerate → Update Supabase Auth + Vercel/GitHub → Redeploy |
| `GITHUB_CLIENT_SECRET` | Quarterly | GitHub Settings → Regenerate → Update Supabase Auth + Vercel/GitHub → Redeploy |
| `RESEND_API_KEY` | Quarterly | Resend Dashboard → Regenerate → Update Vercel → Redeploy |
| `STRIPE_SECRET_KEY` | Quarterly | Stripe Dashboard → Regenerate → Update Vercel → Redeploy |
| `SENTRY_DSN` | Annually | Sentry → Regenerate → Update Vercel → Redeploy |

### Emergency Rotation

If any secret is compromised:
1. **Immediately** revoke/regenerate at source
2. Update in Vercel Dashboard (takes effect on next deploy)
3. Update in GitHub Actions secrets
4. Trigger production redeploy
5. Verify application functional
6. Audit logs for unauthorized access

---

## Troubleshooting

### Common Issues

| Error | Cause | Fix |
|-------|-------|-----|
| `NEXT_PUBLIC_SUPABASE_URL is not defined` | Missing in Vercel env | Add to Vercel Dashboard → Environment Variables |
| `Invalid API key` | Wrong anon/service key | Verify keys match Supabase project |
| `Connection refused` | Wrong DATABASE_URL | Use pooled connection string (port 6543) |
| `OAuth redirect mismatch` | Redirect URL mismatch | Update provider console + Supabase Auth settings |
| `Rate limit exceeded` | Upstash token invalid | Verify UPSTASH_REDIS_REST_TOKEN |
| `Bucket not found` | Storage bucket missing | Create bucket in Supabase Dashboard |

### Debug Commands

```bash
# Verify env vars in Vercel build
vercel env ls --prod --token=$VERCEL_TOKEN

# Check runtime env (in API route)
console.log(process.env.NEXT_PUBLIC_SUPABASE_URL)

# Test Supabase connection
curl -H "apikey: $ANON_KEY" "$SUPABASE_URL/rest/v1/users?select=count"

# Test Redis connection
curl -H "Authorization: Bearer $UPSTASH_TOKEN" "$UPSTASH_URL/ping"
```

---

*Last Updated: 2026-12-17 | Owner: DevOps Engineer | Review: Before each production deploy*