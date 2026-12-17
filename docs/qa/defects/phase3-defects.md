# Phase 3 Defects Tracker

**Project:** ERVION Platform  
**Phase:** 3 - Assessment System and Certificate Features  
**Date:** 2026-12-17  
**QA Engineer:** ERVION QA Agent  

---

## Defect Summary

| ID | Severity | Status | Title | Component |
|----|----------|--------|-------|-----------|
| DEF-001 | Medium | OPEN | PDF Certificate Download Not Implemented | Certificates |
| DEF-002 | Medium | OPEN | Admin Grading UI Missing | Admin / Assessments |
| DEF-003 | Low | OPEN | QR Code External Dependency | Certificates |
| DEF-004 | Low | OPEN | Markdown XSS Risk | Course Player |

---

## Detailed Defects

### DEF-001: PDF Certificate Download Not Implemented

**Severity:** Medium  
**Priority:** P2  
**Status:** OPEN  
**Component:** Certificate Detail Page, Certificate Library  
**Files:** 
- `src/app/certificates/[id]/page.tsx` (line 282-285)
- `src/app/certificates/page.tsx` (line 146-149)

**Description:**
The "Download PDF" buttons on both certificate detail page and certificate library cards only show an alert message: `'PDF download would be implemented here'`. No actual PDF generation occurs.

**Steps to Reproduce:**
1. Navigate to `/certificates` (as authenticated student with certificates)
2. Click "Download PDF" icon on any certificate card
3. Observe alert dialog
4. Navigate to `/certificates/{certificateId}`
5. Click "Download PDF" button in footer
6. Observe alert dialog

**Expected Behavior:**
- Generates and downloads a PDF version of the certificate
- PDF includes: certificate number, recipient name, course title, issue date, QR code, verification URL

**Actual Behavior:**
- Shows JavaScript alert: "PDF download would be implemented here"

**Impact:**
- Users cannot download printable PDF certificates
- Reduces professional utility of certificates
- Workaround: Browser "Print to PDF" (loses formatting)

**Root Cause:**
- Placeholder implementation left in codebase
- No PDF generation library integrated (e.g., @react-pdf/renderer, pdfkit, puppeteer)

**Suggested Fix:**
1. Add PDF generation library (recommendation: `@react-pdf/renderer` for React-based PDF)
2. Create CertificatePDF component matching certificate detail design
3. Implement download handler that generates blob and triggers download
4. Add loading state during generation

**Acceptance Criteria:**
- [ ] Clicking "Download PDF" generates actual PDF file
- [ ] PDF contains all certificate information
- [ ] QR code included in PDF
- [ ] File named appropriately (e.g., `ERV-2026-ABC12345.pdf`)

---

### DEF-002: Admin Grading UI Missing

**Severity:** Medium  
**Priority:** P2  
**Status:** OPEN  
**Component:** Admin Dashboard, Assessments  
**Files:**
- `src/app/admin/page.tsx` (entire file - placeholder only)
- API: `src/app/api/assessments/[id]/attempt/[attemptId]/route.ts` (grading endpoint exists)

**Description:**
The admin dashboard at `/admin` displays "Admin dashboard coming soon..." with no functionality. While the API endpoint for grading assessments exists (`PATCH /api/assessments/[id]/attempt/[attemptId]` with gradeAttemptSchema), there is no UI for admins to:
- View submitted ASSIGNMENT/PROJECT attempts
- Grade attempts with score and feedback
- See list of pending grading items

**Steps to Reproduce:**
1. Log in as admin user
2. Navigate to `/admin`
3. Observe placeholder page
4. Try to find grading interface - none exists

**Expected Behavior:**
- Admin dashboard shows pending grading queue
- Can view student submissions for ASSIGNMENT/PROJECT
- Can enter score (0-100) and feedback
- Submitting grade updates attempt status to GRADED/PASSED/FAILED
- Student notified of grade

**Actual Behavior:**
- Placeholder page with no functionality
- Grading only possible via direct API calls

**Impact:**
- Admins cannot grade manual assessments through UI
- Blocks completion of ASSIGNMENT/PROJECT assessment types
- Manual database updates required for grading

**Root Cause:**
- Admin UI not implemented in Phase 3 scope
- API endpoints exist but frontend missing

**Suggested Fix:**
1. Build admin dashboard with:
   - Pending grading list (filter by course, assessment, student)
   - Submission detail view (show student answers)
   - Grading form (score input, feedback textarea)
   - Bulk actions support
2. Connect to existing grading API endpoint
3. Add real-time updates (SSE or polling)

**Acceptance Criteria:**
- [ ] Admin can view all SUBMITTED attempts requiring grading
- [ ] Admin can view student's answers for each question
- [ ] Admin can enter score and optional feedback
- [ ] On submit, attempt status updated correctly
- [ ] Student receives notification

---

### DEF-003: QR Code External Dependency

**Severity:** Low  
**Priority:** P3  
**Status:** OPEN  
**Component:** Certificate Detail Page  
**Files:**
- `src/app/certificates/[id]/page.tsx` (line 61)

**Description:**
QR code for certificate verification is generated using external service `https://api.qrserver.com/v1/create-qr-code/`. This creates:
- External dependency for core feature
- Potential privacy concern (verification URLs sent to third party)
- No SLA or guarantee of service availability
- Network latency for QR code loading

**Code:**
```typescript
setQrCodeUrl(`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(data.certificate.verificationUrl)}`)
```

**Expected Behavior:**
- QR code generated client-side or via internal API
- No external requests for certificate data

**Actual Behavior:**
- Image src points to external qrserver.com
- Certificate verification URL sent in query parameter

**Impact:**
- Low - QR code is non-critical (verification URL displayed textually)
- Privacy: verification URLs (which are public anyway) sent to third party
- Reliability: if qrserver.com down, QR code broken

**Suggested Fix:**
1. Use client-side QR generation library (e.g., `qrcode.react`, `qrcode`)
2. Or create internal API endpoint `/api/certificates/[id]/qr` that generates QR server-side
3. Remove external dependency

**Acceptance Criteria:**
- [ ] QR code generated without external requests
- [ ] QR code contains correct verification URL
- [ ] Works offline (if client-side generation)

---

### DEF-004: Markdown XSS Risk in Lesson Content

**Severity:** Low (Potential High if exploited)  
**Priority:** P3  
**Status:** OPEN  
**Component:** Course Player - Lesson Page  
**Files:**
- `src/app/learn/[courseId]/[lessonId]/page.tsx` (lines 271-288, `renderMarkdown` function)

**Description:**
The `renderMarkdown` function uses `dangerouslySetInnerHTML` with basic regex replacements for markdown parsing. This is not a proper HTML sanitizer and could allow XSS if lesson content contains malicious HTML/JS.

**Current Implementation:**
```typescript
function renderMarkdown(content: string) {
  return (
    <div dangerouslySetInnerHTML={{ __html: 
      content
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code class="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono">$1</code>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>')
        .replace(/^/, '<p>')
        .replace(/$/, '</p>')
    }} />
  )
}
```

**Vulnerabilities:**
1. **Incomplete escaping** - Only handles `&`, `<`, `>` but not quotes (`"`, `'`) which can break attributes
2. **Regex injection** - Malicious content could break regex patterns
3. **No sanitization** - If any HTML slips through, it executes
4. **Event handlers** - `onerror`, `onload` etc. not prevented

**Attack Vector:**
Admin creates lesson with content: `<img src=x onerror=alert('XSS')>` - the `<` and `>` are escaped but if there's any bypass...

**Expected Behavior:**
- Use proven markdown library with built-in sanitization (e.g., `react-markdown` with `remark-gfm` + `rehype-sanitize`)
- Or use DOMPurify to sanitize output

**Actual Behavior:**
- Custom regex-based parser with `dangerouslySetInnerHTML`

**Impact:**
- Potential XSS if admin account compromised or malicious admin
- Lesson content is stored in database and rendered to students
- Could steal session cookies, perform actions as student

**Suggested Fix:**
1. Replace with `react-markdown` + `rehype-sanitize`:
   ```bash
   npm install react-markdown remark-gfm rehype-sanitize
   ```
2. Use proper component:
   ```tsx
   import ReactMarkdown from 'react-markdown'
   import rehypeSanitize from 'rehype-sanitize'
   
   <ReactMarkdown rehypePlugins={[rehypeSanitize]} components={{ code: CodeBlock }} />
   ```
3. Remove `dangerouslySetInnerHTML` entirely

**Acceptance Criteria:**
- [ ] Markdown renders correctly (bold, italic, code, links, lists)
- [ ] No `dangerouslySetInnerHTML` used
- [ ] XSS payloads neutralized (test with common payloads)
- [ ] Existing lesson content still renders correctly

---

## Defect Metrics

| Severity | Count | Resolved | Open |
|----------|-------|----------|------|
| Critical | 0 | 0 | 0 |
| High | 0 | 0 | 0 |
| Medium | 2 | 0 | 2 |
| Low | 2 | 0 | 2 |
| **Total** | **4** | **0** | **4** |

---

## Resolution Tracking

| Defect ID | Assigned To | Target Date | Resolved Date | Verification |
|-----------|-------------|-------------|---------------|--------------|
| DEF-001 | Frontend Engineer | Next Sprint | | |
| DEF-002 | Frontend Engineer | Next Sprint | | |
| DEF-003 | Frontend Engineer | Backlog | | |
| DEF-004 | Frontend Engineer | Next Sprint | | |

---

## Notes

- DEF-001 and DEF-002 are **known limitations** documented in Phase 3 scope
- DEF-004 should be prioritized higher if any user-generated content is allowed in lessons
- All defects should be verified by QA after fix implementation
- Regression tests should be added for DEF-004 (XSS test cases)

---

*End of Defects Tracker*