# Security Review: Auth & API Implementation

**Date:** 2026-12-17  
**Reviewer:** Security Reviewer  
**Scope:** TASK-024 (Auth) + TASK-025 (API)  
**Status:** Findings documented — remediation required

---

## Findings Summary

| Severity | Count | Status |
|----------|-------|--------|
| **Critical** | 1 | Must fix before production |
| **High** | 3 | Must fix before production |
| **Medium** | 5 | Fix in parallel |
| **Low** | 4 | Nice to have |
| **Info** | 3 | Informational |
| **Total** | **16** | |

---

## 🔴 Critical Findings

### FIND-001 (Critical): No Rate Limiting on Auth Endpoints

**Affected Files:**
- `src/modules/auth/actions/signup.ts`
- `src/modules/auth/actions/signin.ts`
- `src/modules/auth/actions/oauth.ts`
- `src/modules/auth/actions/reset-password.ts`
- `src/middleware.ts`

**Description:** All authentication endpoints (signup, signin, OAuth initiation, password reset) have zero protection against brute force attacks, credential stuffing, and account enumeration.

**Impact:** Attackers can perform unlimited login attempts, password reset requests, and account creation attempts. This violates OWASP ASVS 4.0 V2.2 and basic security hygiene.

**Reproduction:**
```bash
# Unlimited signup attempts
for i in {1..1000}; do curl -X POST http://localhost:3000/api/auth/signup -d "email=test$i@test.com&password=Pass1234&fullName=Test"; done

# Unlimited password reset requests
for i in {1..1000}; do curl -X POST http://localhost:3000/api/auth/reset-password -d "email=victim@target.com"; done
```

**Recommended Remediation:**
1. Implement rate limiting using **Upstash Redis** (free tier: 10k requests/day) or **Vercel Edge Middleware**
2. Apply to all auth endpoints:
   - Signup: 5 requests/hour per IP
   - Signin: 10 requests/15 minutes per IP
   - Password reset request: 3 requests/hour per email
   - OAuth initiation: 20 requests/hour per IP
3. Return `429 Too Many Requests` with `Retry-After` header
4. Log rate limit events for monitoring

---

## 🟠 High Findings

### FIND-002 (High): No Rate Limiting on API Endpoints

**Affected Files:** All files in `src/app/api/**/*.ts`

**Description:** All 24 API endpoints lack rate limiting, making them vulnerable to abuse, DoS, and resource exhaustion.

**Impact:** Attackers can exhaust serverless function quotas, database connections, and bandwidth on free tiers (Vercel: 6000 build mins, 100GB bandwidth; Supabase: 500MB DB, 2GB bandwidth).

**Recommended Remediation:**
1. Implement global rate limiting middleware (Upstash Redis or Vercel Edge)
2. Tiered limits:
   - Authenticated users: 100 requests/minute
   - Public endpoints: 30 requests/minute per IP
   - Admin endpoints: 200 requests/minute
3. Return `429` with `Retry-After` and `X-RateLimit-*` headers

---

### FIND-003 (High): Account Enumeration via Signup

**Affected Files:** `src/modules/auth/actions/signup.ts`

**Description:** Supabase Auth returns distinct error messages for existing vs non-existing emails during signup, allowing attackers to enumerate valid accounts.

**Current Code:**
```typescript
// signup.ts line ~60
if (error) return { error: error.message }
// Returns: "User already registered" for existing emails
```

**Impact:** Attackers can verify if an email is registered, facilitating targeted phishing, credential stuffing, and privacy violations.

**Reproduction:**
```bash
# Existing email
curl -X POST http://localhost:3000/api/auth/signup -d "email=existing@user.com&password=Pass1234&fullName=Test"
# Returns: { "error": "User already registered" }

# Non-existing email  
curl -X POST http://localhost:3000/api/auth/signup -d "email=notexist@user.com&password=Pass1234&fullName=Test"
# Returns: { "success": true } (or different error)
```

**Recommended Remediation:**
1. Always return identical response for signup regardless of email existence
2. Response: `{ success: true, message: "If this email exists, a confirmation link has been sent" }`
3. Send confirmation email only if account doesn't exist (Supabase handles this)
4. Apply same pattern to password reset request

---

### FIND-004 (High): Missing HSTS Header

**Affected Files:** `vercel.json`

**Description:** `Strict-Transport-Security` header is missing from Vercel configuration. This is a baseline security requirement for production HTTPS sites.

**Impact:** Without HSTS, browsers may connect via HTTP on first visit or after certificate errors, enabling SSL stripping attacks.

**Recommended Remediation:**
Add to `vercel.json` headers array:
```json
{
  "key": "Strict-Transport-Security",
  "value": "max-age=31536000; includeSubDomains; preload"
}
```
Then submit domain to HSTS preload list (https://hstspreload.org/).

---

## 🟡 Medium Findings

### FIND-005 (Medium): Email Exposure in API Responses

**Affected Files:**
- `src/app/api/users/me/route.ts` (GET)
- `src/app/api/auth/user/route.ts` (GET)
- `src/app/api/users/[id]/route.ts` (GET)

**Description:** User email addresses returned in API responses for authenticated users. While not a vulnerability per se, this is unnecessary PII exposure that increases attack surface if logs/tokens are leaked.

**Recommended Remediation:**
1. Remove `email` from user-facing API responses (GET `/api/users/me`, GET `/api/auth/user`)
2. Keep email in admin-only endpoint (`/api/users/[id]`) with explicit consent/logging
3. If frontend needs email, fetch from separate scoped endpoint

---

### FIND-006 (Medium): Supabase Internal Errors Leaked

**Affected Files:** `src/modules/auth/actions/signup.ts` (line ~60)

**Description:** Raw Supabase error messages returned directly to client, potentially exposing internal implementation details.

**Current Code:**
```typescript
if (error) return { error: error.message }
```

**Recommended Remediation:**
1. Map Supabase errors to generic user-friendly messages:
   ```typescript
   const errorMap = {
     'User already registered': 'If this email exists, a confirmation link has been sent',
     'Invalid email': 'Please enter a valid email address',
     'Password should be at least 6 characters': 'Password must be at least 8 characters',
     // ... default: 'An error occurred. Please try again.'
   }
   return { error: errorMap[error.message] || 'An error occurred' }
   ```

---

### FIND-007 (Medium): No Explicit CORS Configuration

**Affected Files:** `vercel.json`, `next.config.js`

**Description:** API routes rely on Next.js default CORS (same-origin only). No explicit configuration for cross-origin requests from allowed domains (e.g., future mobile app, partner integrations).

**Recommended Remediation:**
1. Add CORS headers to `vercel.json` for API routes:
   ```json
   {
     "source": "/api/(.*)",
     "headers": [
       { "key": "Access-Control-Allow-Origin", "value": "https://ervion.tech" },
       { "key": "Access-Control-Allow-Methods", "value": "GET, POST, PATCH, DELETE, OPTIONS" },
       { "key": "Access-Control-Allow-Headers", "value": "Content-Type, Authorization" },
       { "key": "Access-Control-Allow-Credentials", "value": "true" }
     ]
   }
   ```
2. Handle `OPTIONS` preflight requests

---

### FIND-008 (Medium): Prisma Query Logging Exposes PII

**Affected Files:** `src/lib/prisma.ts`

**Description:** Prisma client configured with `log: ['query', 'error', 'warn']` in development, which logs full SQL queries including PII (emails, names) to console.

**Current Code:**
```typescript
log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error']
```

**Recommended Remediation:**
1. Disable query logging in development or filter PII:
   ```typescript
   log: ['error', 'warn'] // Remove 'query'
   // Or use custom logger that redacts sensitive fields
   ```
2. Never enable query logging in production

---

### FIND-009 (Medium): TOCTOU Race Condition in Admin Role Verification

**Affected Files:** `src/middleware.ts` (lines 147-157), `src/modules/auth/utils/requireAdmin.ts` (lines 211-219)

**Description:** Admin check queries `profiles` table after `getUser()` — a time gap exists where role could be revoked between checks.

**Code Pattern:**
```typescript
// middleware.ts
const { data: { user } } = await supabase.auth.getUser()
// ... time gap ...
const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
```

**Impact:** Theoretical window where revoked admin retains access for one request. Low practical risk given single-admin setup, but architectural concern.

**Recommended Remediation:**
1. Document as accepted risk for current single-admin scope
2. Future: Use Supabase custom claims (JWT) for role, or atomic RPC function
3. Add `SELECT FOR SHARE` or materialized view for consistency

---

## 🟢 Low Findings

### FIND-010 (Low): CSP Includes `unsafe-inline` / `unsafe-eval`

**Affected Files:** `vercel.json` (CSP header)

**Description:** Content-Security-Policy includes `'unsafe-inline'` and `'unsafe-eval'` required by Next.js 14 for development hot reload and inline scripts.

**Note:** This is a framework requirement, not a code defect. Acceptable for now.

---

### FIND-011 (Low): Missing `security.txt`

**Affected Files:** None (not implemented)

**Description:** No `/.well-known/security.txt` for vulnerability disclosure per RFC 9116.

**Recommended Remediation:** Add static file at `public/.well-known/security.txt`:
```
Contact: mailto:security@ervion.tech
Expires: 2027-12-31T23:59:59.000Z
Preferred-Languages: en
Canonical: https://ervion.tech/.well-known/security.txt
```

---

### FIND-012 (Low): Permissions-Policy Could Be Stricter

**Affected Files:** `vercel.json`

**Description:** Current Permissions-Policy blocks camera, microphone, geolocation. Could also block: `payment`, `usb`, `bluetooth`, `hid`, `serial`, `magnetometer`, `gyroscope`, `accelerometer`.

**Recommended Remediation:** Update vercel.json Permissions-Policy header.

---

### FIND-013 (Low): Server Actions CSRF Protection Undocumented

**Affected Files:** ADR-002, all Server Actions

**Description:** Next.js Server Actions use built-in CSRF protection via `next-action` header and form token. Not documented for team awareness.

**Recommended Remediation:** Document in `docs/architecture/decisions/ADR-002.md` that CSRF is handled by framework.

---

## ℹ️ Info Findings

### FIND-014 (Info): Service Role Usage Correct

**Affected Files:** None directly (database access pattern)

**Description:** Verified that service role key (`SUPABASE_SERVICE_ROLE_KEY`) is only used in:
- Admin Server Actions with explicit `requireAdmin()` authorization
- Certificate generation (service role bypasses RLS for system-issued certificates)
- No user-facing code uses service role

**Status:** ✅ Correct

---

### FIND-015 (Info): Password Reset Token Expiry Undocumented

**Affected Files:** `src/modules/auth/actions/reset-password.ts`, Supabase dashboard

**Description:** Supabase password reset tokens default to 24-hour expiry. Not documented in code or runbooks.

**Recommended Remediation:** Document in `docs/runbooks/auth-operations.md`:
- Token TTL: 24 hours (Supabase default)
- Single-use: Yes
- Rate limit: 3 requests/hour per email (to implement)

---

### FIND-016 (Info): OAuth PKCE and State Handled by Supabase

**Affected Files:** `src/modules/auth/actions/oauth.ts`, `@supabase/ssr`

**Description:** Confirmed that `@supabase/ssr` implements PKCE and state parameter automatically for OAuth flows. No additional implementation needed.

**Status:** ✅ Correct

---

## Remediation Priority for Build Coordinator

### Phase 1: BLOCKERS (Before Production Deployment)
| Finding | Owner | Est. Effort |
|---------|-------|-------------|
| FIND-001 Rate limiting (auth) | Backend + DevOps | 2-4 hrs |
| FIND-002 Rate limiting (API) | Backend + DevOps | 2-4 hrs |
| FIND-003 Account enumeration | Backend | 1 hr |
| FIND-004 HSTS header | DevOps | 15 min |

### Phase 2: PARALLEL (Before Launch)
| Finding | Owner | Est. Effort |
|---------|-------|-------------|
| FIND-005 Email exposure | Backend | 1 hr |
| FIND-006 Error sanitization | Backend | 1 hr |
| FIND-007 CORS config | DevOps | 30 min |
| FIND-008 Prisma logging | Backend | 15 min |
| FIND-009 TOCTOU documentation | Architect | 30 min |

### Phase 3: POST-LAUNCH
| Finding | Owner | Est. Effort |
|---------|-------|-------------|
| FIND-010 CSP planning | Frontend | 2 hrs |
| FIND-011 security.txt | DevOps | 15 min |
| FIND-012 Permissions-Policy | DevOps | 15 min |
| FIND-013 CSRF docs | Backend | 30 min |

---

## Verification Checklist for QA Engineer

When fixes are implemented, verify:

- [ ] **Rate Limiting**: 429 responses with `Retry-After` headers on auth/API abuse
- [ ] **Account Enumeration**: Identical signup responses for existing/non-existing emails
- [ ] **HSTS**: `curl -I https://domain` shows `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- [ ] **Email Exposure**: `/api/users/me` response lacks `email` field
- [ ] **CORS**: Cross-origin fetch to `/api/*` blocked without allowed origin
- [ ] **Prisma Logging**: No SQL with PII in `npm run dev` console output
- [ ] **Error Sanitization**: Signup returns generic message for existing email

---

*End of Security Review Report. 16 findings documented. Critical/High blockers identified for Phase 1 remediation.*