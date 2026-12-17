# ERVION Platform — Vercel Production Deployment Report

**Date:** 2026-12-18  
**Prepared by:** DevOps Engineer  
**Status:** READY FOR DEPLOYMENT — Awaiting Supabase credentials and manual Vercel/GitHub configuration

---

## Executive Summary

The ERVION platform is **code-complete and build-verified** for production deployment. All automated checks pass locally. The remaining steps require manual configuration in Vercel Dashboard, GitHub Settings, and Supabase Dashboard using credentials that must be provided by the Supabase agent.

### Local Verification Results

| Check | Status | Details |
|-------|--------|---------|
| `npm run build` | ✅ PASS | 43 pages generated, no errors |
| `npm run type-check` | ✅ PASS | No TypeScript errors |
| `npm test` | ✅ PASS | 72 tests in 4 test files |
| Security headers | ✅ CONFIGURED | CSP, HSTS, X-Frame-Options, etc. in `vercel.json` |
| Health endpoint | ✅ ADDED | `/api/health` returns JSON status |
| CI/CD workflows | ✅ CREATED | `.github/workflows/ci.yml`, `preview.yml`, `deploy.yml` |

---

## Prerequisites (BLOCKING — Requires Supabase Agent)

The following **must be provided by the Supabase agent** before proceeding:

| Variable | Description | Source |
|----------|-------------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project REST API URL | Supabase Dashboard → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anonymous public key (client-safe) | Supabase Dashboard → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (server-only, admin) | Supabase Dashboard → Settings → API |
| `DATABASE_URL` | Pooled PostgreSQL connection string (port 6543) | Supabase Dashboard → Settings → Database → Connection Pooling |
| `NEXT_PUBLIC_SITE_URL` | Production site URL | **Fixed:** `https://ervion.tech` |

**Additional (to be created):**

| Variable | Description | Action Required |
|----------|-------------|-----------------|
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST endpoint | Create free database at [upstash.com](https://upstash.com) |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token | From Upstash Console → REST API tab |

---

## Deployment Steps Checklist

### Phase 1: Supabase Production Setup (Supabase Agent)

- [ ] Create Supabase production project
- [ ] Run migrations: `supabase db push` or Prisma migrate
- [ ] Enable RLS on all tables (see `docs/database/rls-policies.sql`)
- [ ] Create storage buckets: `avatars`, `resumes`, `certificates`
- [ ] Configure Auth providers (Google, GitHub) with production redirect URLs
- [ ] Set Site URL: `https://ervion.tech`
- [ ] Add Redirect URLs: `https://ervion.tech/auth/callback`
- [ ] Provide all 5 required credentials to DevOps

### Phase 2: Upstash Redis Setup (DevOps)

- [ ] Create free account at [upstash.com](https://upstash.com)
- [ ] Create Redis database: `ervion-rate-limit`
- [ ] Region: `us-east-1` (matches Vercel `iad1`)
- [ ] Copy REST URL and REST Token
- [ ] Test connection:
  ```bash
  curl -X POST "$UPSTASH_REDIS_REST_URL/set/test-key" \
    -H "Authorization: Bearer $UPSTASH_REDIS_REST_TOKEN" \
    -d '"test-value"'
  curl "$UPSTASH_REDIS_REST_URL/get/test-key" \
    -H "Authorization: Bearer $UPSTASH_REDIS_REST_TOKEN"
  ```

### Phase 3: Vercel Project Creation (DevOps — Manual)

1. Go to https://vercel.com/dashboard
2. "Add New..." → "Project"
3. Import GitHub repository: `ervion/platform`
4. **Configuration:**
   - Framework: Next.js (auto-detected)
   - Build Command: `npm run build` (or `pnpm run build`)
   - Output Directory: `.next`
   - Install Command: `npm install` (or `pnpm install --frozen-lockfile`)
   - Root Directory: `.`

5. **Project Settings → General:**
   - Regions: `iad1` (US East)
   - Functions: Max Duration 60s, Memory 1024MB (already in `vercel.json`)

6. **Project Settings → Environment Variables** (add for **Production**, **Preview**, **Development**):

   | Variable | Value | Environment |
   |----------|-------|-------------|
   | `NEXT_PUBLIC_SUPABASE_URL` | [from Supabase] | All |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | [from Supabase] | All |
   | `SUPABASE_SERVICE_ROLE_KEY` | [from Supabase] | All |
   | `DATABASE_URL` | [pooled from Supabase] | All |
   | `NEXT_PUBLIC_SITE_URL` | `https://ervion.tech` | Production |
   | `NEXT_PUBLIC_SITE_URL` | (auto-preview-url) | Preview |
   | `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Development |
   | `UPSTASH_REDIS_REST_URL` | [from Upstash] | All |
   | `UPSTASH_REDIS_REST_TOKEN` | [from Upstash] | All |
   | `GOOGLE_CLIENT_ID` | [from Google Cloud] | All |
   | `GOOGLE_CLIENT_SECRET` | [from Google Cloud] | All |
   | `GITHUB_CLIENT_ID` | [from GitHub] | All |
   | `GITHUB_CLIENT_SECRET` | [from GitHub] | All |

7. **Project Settings → Domains:**
   - Add custom domain: `ervion.tech`
   - Configure DNS (A record `@` → `76.76.21.21`, CNAME `www` → `cname.vercel-dns.com`)
   - SSL auto-provisioned

### Phase 4: GitHub Actions Secrets (DevOps — Manual)

Go to GitHub Repository → Settings → Secrets and variables → Actions → New repository secret:

| Secret | Source | Used In |
|--------|--------|---------|
| `VERCEL_TOKEN` | Vercel Account Settings → Tokens | CI, Preview, Production |
| `VERCEL_ORG_ID` | Vercel CLI: `vercel inspect <deployment>` | CI, Preview, Production |
| `VERCEL_PROJECT_ID` | Vercel CLI or Project Settings | CI, Preview, Production |
| `UPSTASH_REDIS_REST_URL` | Upstash Console | CI, Preview, Production |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Console | CI, Preview, Production |
| `TEST_DATABASE_URL` | Separate test DB (Supabase preview branch) | CI only |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase production | CI, Build verification |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase production | CI, Build verification |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase production | CI, Build verification |
| `DATABASE_URL` | Supabase production pooled | Build verification |

**Getting Vercel IDs:**
```bash
vercel login
vercel project ls
# Or inspect a deployment:
vercel inspect <deployment-url>
# Look for "Project ID" and "Org ID"
```

### Phase 5: GitHub Environment Protection (DevOps — Manual)

**Settings → Environments → `production`:**
- Required reviewers: Add Project Owner / team
- Wait timer: 5 minutes
- Deployment branches: `main` only
- Secrets: All production secrets from Phase 4

**Settings → Environments → `preview`:**
- No protection rules
- Secrets: Preview-specific (Vercel tokens, Upstash)

### Phase 6: Deploy & Verify (DevOps)

1. **Trigger deployment:** Push to `main` branch
2. **Monitor:** GitHub Actions → `deploy-production` workflow
3. **Wait for approval:** GitHub Environments will pause for reviewer approval
4. **Verify deployment:** Run verification script:
   ```bash
   ./scripts/verify-deployment.sh
   ```
4. **Check Vercel Dashboard:** Confirm deployment status, function logs

---

## Configuration Files Status

| File | Status | Notes |
|------|--------|-------|
| `vercel.json` | ✅ Complete | Security headers, cron jobs, functions config, rewrites |
| `.github/workflows/ci.yml` | ✅ Complete | Lint, type-check, test, build, migration test, preview deploy |
| `.github/workflows/preview.yml` | ✅ Fixed | Removed Windows paths, works on Linux runners |
| `.github/workflows/deploy.yml` | ✅ Fixed | Removed Windows paths, production approval gate |
| `.env.example` | ✅ Complete | All required variables documented |
| `docs/infrastructure/env-variable-checklist.md` | ✅ Complete | Full matrix with sources and rotation schedule |
| `docs/infrastructure/ci-cd.md` | ✅ Complete | Pipeline architecture, troubleshooting |
| `docs/runbooks/deployment.md` | ✅ Exists | Deployment procedures |
| `docs/runbooks/rollback.md` | ✅ Exists | Rollback procedures |
| `src/app/api/health/route.ts` | ✅ Added | Health endpoint for smoke tests |

---

## Free Tier Limits & Monitoring

| Service | Free Limit | Current Usage | Alert Threshold |
|---------|------------|---------------|-----------------|
| GitHub Actions | 2,000 min/mo | ~200 min/deploy | 1,600 min (80%) |
| Vercel Build | 6,000 min/mo | ~3 min/deploy | 4,800 min (80%) |
| Vercel Bandwidth | 100 GB/mo | TBD | 80 GB (80%) |
| Vercel Functions | 12 functions | 12 configured | 10 (80%) |
| Supabase DB | 500 MB | TBD | 400 MB (80%) |
| Supabase Bandwidth | 2 GB/mo | TBD | 1.6 GB (80%) |
| Supabase Auth MAU | 1M | TBD | 800K (80%) |
| Upstash Redis | 10K req/day | TBD | 7K/day (70%) |

**Cost Monitoring:** All services on free tier. No paid services without Project Owner approval.

---

## Post-Deployment Verification Checklist

- [ ] Homepage loads at `https://ervion.tech` (200 OK)
- [ ] Health endpoint returns JSON: `https://ervion.tech/api/health`
- [ ] Login page accessible: `https://ervion.tech/login`
- [ ] Internships page accessible: `https://ervion.tech/internships`
- [ ] Protected routes redirect to login: `/courses`, `/dashboard`, `/admin`
- [ ] OAuth flows work (Google, GitHub)
- [ ] Database queries execute (check Vercel function logs)
- [ ] Rate limiting works (test 429 responses)
- [ ] File uploads work (resume, avatar)
- [ ] Security headers present (check with `curl -I`)
- [ ] Custom domain SSL valid
- [ ] No "undefined" env variable errors in Vercel logs
- [ ] Cron jobs scheduled (certificate expiry, internship reminders)

---

## Rollback Procedure

If deployment has issues:

1. Go to Vercel Dashboard → Deployments
2. Find previous successful deployment
3. Click "..." → "Promote to Production"
4. Or use CLI: `vercel rollback <deployment-url> --token=$VERCEL_TOKEN`

See `docs/runbooks/rollback.md` for detailed procedure.

---

## Contact & Escalation

- **DevOps Engineer:** This deployment
- **Supabase Agent:** Database, Auth, Storage credentials
- **Project Owner:** Approval for production deployment, paid services
- **Security Reviewer:** Pre-deployment security review (completed for Phase 4)

---

## Appendix: Environment Variable Quick Reference

### Production (Vercel Dashboard)
```
NEXT_PUBLIC_SUPABASE_URL=https://<prod-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<prod-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<prod-service-role-key>
DATABASE_URL=postgresql://postgres.<prod-ref>:<password>@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true
NEXT_PUBLIC_SITE_URL=https://ervion.tech
UPSTASH_REDIS_REST_URL=https://<prod-id>.upstash.io
UPSTASH_REDIS_REST_TOKEN=<prod-token>
GOOGLE_CLIENT_ID=<prod-google-client-id>
GOOGLE_CLIENT_SECRET=<prod-google-secret>
GITHUB_CLIENT_ID=<prod-github-client-id>
GITHUB_CLIENT_SECRET=<prod-github-secret>
```

### GitHub Actions Secrets
```
VERCEL_TOKEN=<from-vercel>
VERCEL_ORG_ID=<from-vercel>
VERCEL_PROJECT_ID=<from-vercel>
TEST_DATABASE_URL=<separate-test-db>
UPSTASH_REDIS_REST_URL=<same-as-prod>
UPSTASH_REDIS_REST_TOKEN=<same-as-prod>
NEXT_PUBLIC_SUPABASE_URL=<same-as-prod>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<same-as-prod>
SUPABASE_SERVICE_ROLE_KEY=<same-as-prod>
DATABASE_URL=<same-as-prod>
```

---

**Next Action:** Await Supabase agent credentials → Execute Phase 3-6 → Report deployment status.