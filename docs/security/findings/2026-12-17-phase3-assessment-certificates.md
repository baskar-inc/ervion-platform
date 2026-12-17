# Security Review: Phase 3 Assessment and Certificate APIs
**Date:** 2026-12-17
**Reviewer:** Security Reviewer
**Scope:** Assessment API (src/app/api/assessments/) and Certificate API (src/app/api/certificates/)
**Status:** Complete

---

## Executive Summary

| Severity | Count |
|----------|-------|
| Critical | 1 |
| High | 2 |
| Medium | 3 |
| Low | 3 |
| Info | 1 |

**Overall Risk Level:** HIGH — Critical certificate number generation flaw and missing attempt limits require immediate remediation before production deployment.

---

## Findings

### CRITICAL-001: Certificate Number Generation Uses Non-Cryptographic Random

**Affected Files:**
- src/lib/validation/certificate.ts (line 49)
- src/app/api/certificates/route.ts (lines 171-175)
- src/app/api/assessments/[id]/attempt/[attemptId]/submit/route.ts (lines 211-213)
- src/modules/certificates/actions/checkEligibility.ts (lines 62-64)
- src/app/api/cron/check-certificates/route.ts (lines 72-74)

**Description:** Certificate numbers are generated using Math.random() which is a pseudo-random number generator (PRNG) not suitable for cryptographic purposes. The format ERV-{YEAR}-{RANDOM8} uses 36^8 = 2.8 trillion combinations, but Math.random() output can be predicted or brute-forced by an attacker observing generated values.

**Impact:**
- Certificate forgery: Attacker could generate valid-looking certificate numbers
- Verification system compromise: Public verification endpoint could be abused
- Reputation damage: Fake certificates undermine platform credibility

**Reproduction Steps:**
1. Observe several certificate numbers issued in sequence
2. Use PRNG prediction techniques to recover internal state
3. Generate valid certificate numbers for arbitrary users/courses

**Recommended Remediation:**
Replace Math.random() with cryptographically secure random generation using crypto.getRandomValues() or crypto.randomUUID().

**References:**
- OWASP Insecure Randomness
- MDN Crypto.getRandomValues()

---

### HIGH-001: No Limit on Assessment Attempts Per User

**Affected Files:**
- src/app/api/assessments/[id]/attempt/route.ts (lines 59-76)

**Description:** The attempt creation endpoint only prevents concurrent IN_PROGRESS attempts. Once an attempt is submitted, the user can immediately start a new attempt. There is no configured maximum attempts per assessment.

**Impact:**
- Unlimited quiz retakes enabling brute-force passing
- Grade inflation and assessment integrity compromise
- Potential DoS via rapid attempt creation

**Reproduction Steps:**
1. Start assessment attempt
2. Submit answers (even wrong ones)
3. Immediately call POST /api/assessments/[id]/attempt again
4. Repeat indefinitely

**Recommended Remediation:**
Add maxAttempts field to Assessment model and enforce limit in attempt creation endpoint.

---

### HIGH-002: Answer Submission Lacks Question Structure Validation

**Affected Files:**
- src/lib/validation/assessment.ts (lines 76-78)
- src/app/api/assessments/[id]/attempt/[attemptId]/submit/route.ts (lines 108-118)

**Description:** The submitAttemptSchema only validates that answers is a record with union-typed values. It does not validate submitted question IDs exist, answer types match question types, or required questions are answered.

**Impact:**
- Type confusion in grading logic
- Potential to probe assessment structure
- No enforcement of mandatory questions

**Recommended Remediation:**
Enhance submit endpoint to validate answers against actual assessment questions.

---

### MEDIUM-001: Race Condition in Certificate Issuance (Duplicate Certificates)

**Affected Files:**
- src/app/api/assessments/[id]/attempt/[attemptId]/submit/route.ts (lines 140-142, 201-208)
- src/app/api/assessments/[id]/attempt/[attemptId]/route.ts (lines 160-162, 220-226)
- src/app/api/cron/check-certificates/route.ts (lines 52-58, 77-86)
- src/modules/certificates/actions/checkEligibility.ts (lines 53-59, 67-76)

**Description:** Certificate issuance logic checks for existing certificate then creates in separate operations without database-level uniqueness constraint on (userId, courseId). Concurrent requests can all pass the existence check before any creates the certificate.

The schema has @@unique([userId, courseId]) missing — only certificateNumber is unique.

**Impact:** Multiple certificates for same user/course combination, confusion, verification ambiguity.

**Recommended Remediation:**
1. Add database-level unique constraint in Prisma schema: @@unique([userId, courseId])
2. Use upsert or handle P2002 unique constraint violation.

---

### MEDIUM-002: Cron Job Incorrectly Fetches Assessment Attempts

**Affected Files:**
- src/app/api/cron/check-certificates/route.ts (lines 32-38, 61-65)

**Description:** The cron job fetches only the most recent attempt overall for each assessment (take: 1), not the most recent attempt for the specific user. Then it tries to find the user's attempt in that single-attempt array, which fails if the latest attempt belongs to a different user.

**Impact:** Cron job incorrectly skips eligible users or evaluates another user's attempt.

**Recommended Remediation:**
Filter attempts by userId in the include clause.

---

### MEDIUM-003: Server Action checkCertificateEligibility Accepts Arbitrary userId

**Affected Files:**
- src/modules/certificates/actions/checkEligibility.ts (lines 8-14)

**Description:** The server action accepts userId as a parameter and only validates after requireAuth(). Server actions can be invoked directly from client components. A malicious user could call this with another user's ID.

**Impact:** Potential privilege escalation — authenticated user could trigger certificate issuance for other users.

**Recommended Remediation:**
Remove userId parameter — always use authenticated user's ID. Create separate admin-only action if cross-user check needed.

---

### LOW-001: Duplicate Certificate Eligibility Logic in 4 Locations

**Affected Files:**
- src/app/api/assessments/[id]/attempt/[attemptId]/submit/route.ts (lines 162-241)
- src/app/api/assessments/[id]/attempt/[attemptId]/route.ts (lines 183-255)
- src/app/api/cron/check-certificates/route.ts (lines 17-103)
- src/modules/certificates/actions/checkEligibility.ts (lines 7-97)

**Description:** Certificate eligibility check and issuance logic duplicated across four code paths with minor variations.

**Impact:** Maintenance burden, potential for logic drift, inconsistent behavior.

**Recommended Remediation:**
Extract to shared service module, use database transactions.

---

### LOW-002: No Rate Limiting on Assessment Endpoints

**Affected Files:** All assessment API routes

**Description:** Rate limiting not implemented. Assessment endpoints vulnerable to brute-force and DoS.

**Impact:** Automated attack scripts can hammer endpoints.

**Recommended Remediation:**
Implement rate limiting middleware (e.g., @upstash/ratelimit).

---

### LOW-003: Certificate Number Generation Not Deduplicated Across Code Paths

**Affected Files:** Same 5 files as CRITICAL-001

**Description:** generateCertificateNumber() function duplicated in 3 places and inlined in 2 others.

**Impact:** Maintenance risk, potential for format inconsistency.

**Recommended Remediation:**
Single source of truth in src/lib/validation/certificate.ts, import everywhere.

---

### INFO-001: Certificate Verification Returns Unknown User for Missing Profile

**Affected Files:**
- src/app/api/certificates/verify/[certificateNumber]/route.ts (line 43)

**Description:** If certificate user has no profile or fullName is null, verification returns "Unknown User".

**Impact:** Minor UX issue, potential data quality signal.

**Recommended Remediation:**
Ensure profile creation mandatory on registration, add validation.

---

## Verification Checklist for QA

| Check | Test Case | Expected Result |
|-------|-----------|-----------------|
| CRITICAL-001 | Generate 1000 certificates, analyze randomness | No predictable pattern, crypto RNG used |
| HIGH-001 | Attempt quiz 5 times with maxAttempts=3 | 4th attempt rejected with 403 |
| HIGH-002 | Submit answers with extra question IDs | 400 VALIDATION_ERROR |
| HIGH-002 | Submit MCQ answer as string instead of array | 400 VALIDATION_ERROR |
| MEDIUM-001 | Concurrent certificate issuance (2 parallel requests) | Only 1 certificate created |
| MEDIUM-002 | Cron job with mixed user attempts | Correct user attempt evaluated |
| MEDIUM-003 | Call server action with another user ID | FORBIDDEN or uses authenticated user only |
| LOW-001 | All 4 certificate issuance paths produce same result | Consistent behavior |
| LOW-002 | Burst 50 attempt requests in 10 seconds | Rate limited after threshold |
| INFO-001 | Verify certificate for user without profile | Returns valid=false or handles gracefully |

---

## Remediation Priority Order

1. CRITICAL-001 — Certificate number crypto RNG (blocks production)
2. HIGH-001 — Attempt limits (blocks production)
3. HIGH-002 — Answer validation (blocks production)
4. MEDIUM-001 — Unique constraint + upsert (blocks production)
5. MEDIUM-002 — Cron job attempt filtering (high priority)
6. MEDIUM-003 — Server action auth fix (high priority)
7. LOW-001 — Deduplicate eligibility logic (post-launch)
8. LOW-002 — Rate limiting (post-launch, Phase 4)
9. LOW-003 — Centralize certificate number generation (post-launch)
10. INFO-001 — Profile data integrity (monitoring)

---

## Files Changed Summary (for Build Coordinator)

No files modified — this is a review-only report. Findings documented in:
- docs/security/findings/2026-12-17-phase3-assessment-certificates.md

All findings require engineering remediation by Backend Engineer and Database Engineer (for schema changes).