# Infrastructure Cost Analysis

## Free Tier Strategy

**Goal:** Run ERVION platform at $0/month on free tiers with clear upgrade paths.

---

## Service Breakdown

### 1. Vercel (Frontend Hosting + Serverless Functions)

| Resource | Free Tier Limit | ERVION Est. Usage | Headroom | Upgrade Trigger |
|----------|-----------------|-------------------|----------|-----------------|
| Bandwidth | 100 GB/month | ~10 GB/month | 90% | High traffic growth |
| Build Minutes | 6,000 min/month | ~500 min/month | 92% | Frequent deploys, large builds |
| Serverless Functions | 12 functions (concurrent) | ~5 functions | 58% | More API routes |
| Function Duration | 60s (Hobby) / 300s (Pro) | < 30s avg | Good | Heavy computations |
| Edge Functions | Unlimited (Hobby) | ~3 | Good | Middleware growth |
| Custom Domains | Unlimited | 1 (ervion.tech) | Good | Subdomains |
| SSL Certificates | Automatic (Let's Encrypt) | 1 | N/A | N/A |
| Analytics | Basic (Free) | Enabled | N/A | Advanced analytics |

**Current Plan:** Hobby (Free)
**Upgrade Path:** Pro ($20/month) → Enterprise (Custom)

**Pro Upgrade Gives:**
- 1 TB bandwidth
- Unlimited build minutes
- 300s function duration
- Password protection
- Team collaboration

---

### 2. Supabase (PostgreSQL + Auth + Storage + Realtime)

| Resource | Free Tier Limit | ERVION Est. Usage | Headroom | Upgrade Trigger |
|----------|-----------------|-------------------|----------|-----------------|
| Database Size | 500 MB | ~100 MB | 80% | Data growth, media storage |
| Database Bandwidth | 2 GB/month | ~500 MB/month | 75% | High read/write traffic |
| Auth MAU | 1,000,000 | ~10,000 | 99% | User base growth |
| Storage | 50 MB | ~20 MB | 60% | Resume uploads, course assets |
| Storage Bandwidth | 1 GB/month | ~200 MB | 80% | File downloads |
| Realtime | 200 concurrent | ~50 | 75% | Live features |
| Edge Functions | 500k invocations | ~50k | 90% | Auth hooks, webhooks |
| Backups (PITR) | 7 days | 7 days | N/A | Compliance needs |

**Current Plan:** Free
**Upgrade Path:** Pro ($25/month) → Team ($599/month) → Enterprise

**Pro Upgrade Gives:**
- 8 GB database
- 250 GB bandwidth
- 100 GB storage
- 28-day PITR
- SSO/SAML
- Read replicas

---

### 3. Upstash Redis (Rate Limiting)

| Resource | Free Tier Limit | ERVION Est. Usage | Headroom | Upgrade Trigger |
|----------|-----------------|-------------------|----------|-----------------|
| Requests/Day | 10,000 | ~1,000 | 90% | API traffic growth |
| Storage | 256 MB | ~10 MB | 96% | Session data growth |
| Databases | 1 | 1 | 0% | Multi-env separation |
| Eviction Policy | LRU | LRU | N/A | N/A |
| TLS | Included | Enabled | N/A | N/A |

**Current Plan:** Free
**Upgrade Path:** Pay-as-you-go ($0.50/100k requests, $0.25/GB)

**Paid Upgrade Gives:**
- No daily request limit
- Up to 5 GB storage
- Multiple databases
- Global replication
- Dedicated support

---

### 4. GitHub Actions (CI/CD)

| Resource | Free Tier Limit | ERVION Est. Usage | Headroom | Upgrade Trigger |
|----------|-----------------|-------------------|----------|-----------------|
| Minutes/Month (Private) | 2,000 | ~200 | 90% | More workflows, longer builds |
| Storage | 500 MB | ~50 MB | 90% | Artifacts, caches |
| Concurrent Jobs | 20 | ~3 | 85% | Parallel workflows |

**Current Plan:** Free (with GitHub Free)
**Upgrade Path:** GitHub Team ($4/user/mo) → Enterprise ($21/user/mo)

**Team Upgrade Gives:**
- 3,000 min/month private
- 2 GB storage
- Required reviewers
- Draft PRs

---

### 5. Domain & DNS

| Resource | Cost | Notes |
|----------|------|-------|
| Domain (ervion.tech) | ~$15-20/year | External registrar |
| DNS (Vercel Nameservers) | Free | Included with Vercel |
| SSL Certificate | Free | Let's Encrypt via Vercel |

---

## Total Monthly Cost: **$0.00**

### Annual Cost: **~$15-20/year** (domain registration only)

---

## Upgrade Decision Matrix

### When to Upgrade Vercel → Pro ($20/mo)

- [ ] Monthly bandwidth consistently > 80 GB
- [ ] Build minutes consistently > 4,500
- [ ] Need function duration > 60s
- [ ] Need password-protected previews
- [ ] Team collaboration features needed

### When to Upgrade Supabase → Pro ($25/mo)

- [ ] Database size consistently > 400 MB
- [ ] Need > 7 day PITR (compliance)
- [ ] Need read replicas for scaling reads
- [ ] Need SSO/SAML for team
- [ ] Storage consistently > 40 MB

### When to Upgrade Upstash → Paid

- [ ] Daily requests consistently > 8,000
- [ ] Need multiple databases (dev/staging/prod)
- [ ] Need global replication
- [ ] Storage consistently > 200 MB

### When to Upgrade GitHub → Team

- [ ] Actions minutes consistently > 1,500
- [ ] Need required reviewers on PRs
- [ ] Need draft PRs
- [ ] Team size > 1

---

## Cost Monitoring

### Monthly Review Checklist (1st of each month)

- [ ] Check Vercel Dashboard → Usage
- [ ] Check Supabase Dashboard → Reports → Usage
- [ ] Check Upstash Console → Usage
- [ ] Check GitHub Settings → Billing → Actions minutes
- [ ] Document in `docs/infrastructure/cost-log.md`

### Alerting Thresholds (Set in each dashboard)

| Service | Metric | Warning | Critical |
|---------|--------|---------|----------|
| Vercel | Bandwidth | 70 GB | 90 GB |
| Vercel | Build Minutes | 4,000 | 5,500 |
| Supabase | DB Size | 350 MB | 450 MB |
| Supabase | Bandwidth | 1.5 GB | 1.8 GB |
| Upstash | Requests/Day | 7,000 | 9,000 |
| GitHub | Actions Minutes | 1,400 | 1,800 |

---

## Projected Growth Scenarios

### Conservative (Year 1)
- Users: 1,000 MAU
- Courses: 50
- Internships: 100
- **Estimated Cost:** $0/month (all free tiers)

### Moderate (Year 2)
- Users: 10,000 MAU
- Courses: 200
- Internships: 500
- **Estimated Cost:** $25/month (Supabase Pro only)

### Aggressive (Year 3)
- Users: 100,000 MAU
- Courses: 1,000
- Internships: 2,000
- **Estimated Cost:** $45-70/month (Vercel Pro + Supabase Pro)

---

## Cost Optimization Strategies

### Vercel
- Enable **ISR (Incremental Static Regeneration)** for course/internship pages
- Use **Edge Middleware** for auth checks (free, unlimited)
- Optimize bundle size (analyze with `@next/bundle-analyzer`)
- Cache API responses with `Cache-Control` headers

### Supabase
- Enable **connection pooling** (PgBouncer) - already configured
- Use **database indexes** for frequent queries
- Archive old data (completed courses, expired internships)
- Compress stored files (resumes → PDF optimization)

### Upstash
- Use **sliding window** rate limiting (more efficient)
- Cache rate limit results in memory (reduce Redis calls)
- Batch operations where possible

### GitHub Actions
- Cache `node_modules` and `.next` between runs
- Use `pnpm` with `--frozen-lockfile` for faster installs
- Run lint/type-check in parallel
- Only run full test suite on main branch

---

## Budget Approval Process

1. **DevOps** identifies upgrade need (monthly review or alert)
2. **DevOps** documents: current usage, projected growth, cost comparison
3. **Build Coordinator** reviews and validates
4. **Project Owner** approves/rejects with budget allocation
5. **DevOps** executes upgrade, updates documentation

---

## Cost Log Template

```markdown
# Cost Log - YYYY-MM

## Vercel
- Bandwidth: XX GB / 100 GB
- Build Minutes: XXXX / 6000
- Functions: XX concurrent

## Supabase
- DB Size: XX MB / 500 MB
- Bandwidth: XX GB / 2 GB
- Auth MAU: XXXX / 1,000,000
- Storage: XX MB / 50 MB

## Upstash
- Requests: XXX,XXX / 10,000 daily
- Storage: XX MB / 256 MB

## GitHub Actions
- Minutes: XXXX / 2000

## Actions Taken
- [ ] No action needed
- [ ] Optimization applied: [description]
- [ ] Upgrade requested: [service] → [plan]
- [ ] Project Owner notified: [date]
```