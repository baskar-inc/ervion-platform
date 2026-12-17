# QA Test Plan: Phase 3 - Assessment System and Certificate Features

**Document Version:** 1.0  
**Date:** 2026-12-17  
**Environment:** Local Development / Preview Deployments  
**QA Engineer:** ERVION QA Agent  

---

## 1. Scope

This test plan covers Phase 3 Student Features for the ERVION platform:

### Features Under Test

| Feature Area | Task ID | Description |
|--------------|---------|-------------|
| Assessment System | TASK-032 | Start/take/submit assessments, auto-grading, results review |
| Certificate System | TASK-033 | Auto-certificate on completion, manual issuance, library, verification |
| Course Player | TASK-030/031 | Catalog, detail, player sidebar, lesson content, progress tracking |

---

## 2. Test Strategy

### Test Types

| Type | Tool | Coverage Target |
|------|------|-----------------|
| Unit Tests | Vitest | Business logic (grading, certificate number generation, eligibility) |
| Integration Tests | Vitest | API endpoints, database operations, auth flows |
| Component Tests | React Testing Library | UI components in isolation |
| E2E Tests | Playwright | Critical user journeys |
| Accessibility | axe-core + manual | WCAG 2.1 AA compliance |
| Responsive | Playwright | 320px, 768px, 1024px, 1440px |

### Test Data

- Synthetic test data only (no production data)
- Test users: student@test.com, admin@test.com
- Test courses with assessments (QUIZ, ASSIGNMENT, PROJECT)
- Test certificates (course-linked and standalone)

### Environments

- Local: `http://localhost:3000`
- Preview: Vercel PR deployments
- No dedicated staging environment

---

## 3. Test Cases

### 3.1 Assessment System (TASK-032)

#### TC-AS-001: Start Assessment Attempt - Enrolled Student
| Field | Value |
|-------|-------|
| **Preconditions** | User logged in as student; enrolled in course with published assessment |
| **Steps** | 1. Navigate to `/assessments/{assessmentId}/take`<br>2. Observe attempt creation<br>3. Verify questions load |
| **Expected** | Attempt created with IN_PROGRESS status; questions displayed; timer starts if timeLimit set |
| **Priority** | Critical |

#### TC-AS-002: Start Assessment Attempt - Not Enrolled
| Field | Value |
|-------|-------|
| **Preconditions** | User logged in as student; NOT enrolled in course |
| **Steps** | 1. Navigate to `/assessments/{assessmentId}/take` |
| **Expected** | 403 Forbidden error; redirect to dashboard or course page |
| **Priority** | Critical |

#### TC-AS-003: Start Assessment Attempt - Already In Progress
| Field | Value |
|-------|-------|
| **Preconditions** | User has existing IN_PROGRESS attempt for this assessment |
| **Steps** | 1. Navigate to `/assessments/{assessmentId}/take` again |
| **Expected** | Returns existing attempt; does not create duplicate |
| **Priority** | High |

#### TC-AS-004: Take Quiz - Multiple Choice Questions
| Field | Value |
|-------|-------|
| **Preconditions** | Assessment with MULTIPLE_CHOICE questions; attempt in progress |
| **Steps** | 1. Select answer options for each question<br>2. Navigate between questions using Previous/Next<br>3. Verify question navigation shows answered status |
| **Expected** | Answers saved to state; navigation works; progress bar updates; answered questions marked green |
| **Priority** | Critical |

#### TC-AS-005: Take Quiz - True/False Questions
| Field | Value |
|-------|-------|
| **Preconditions** | Assessment with TRUE_FALSE questions |
| **Steps** | 1. Select True/False for each question<br>2. Navigate and verify |
| **Expected** | Radio buttons work; selection persisted |
| **Priority** | High |

#### TC-AS-006: Take Quiz - Short Answer Questions
| Field | Value |
|-------|-------|
| **Preconditions** | Assessment with SHORT_ANSWER questions |
| **Steps** | 1. Type text answer<br>2. Navigate away and back |
| **Expected** | Text input works; answer persisted |
| **Priority** | High |

#### TC-AS-007: Take Quiz - Code Questions
| Field | Value |
|-------|-------|
| **Preconditions** | Assessment with CODE questions |
| **Steps** | 1. Write code in editor<br>2. Navigate away and back |
| **Expected** | Code editor loads; syntax highlighting; answer persisted |
| **Priority** | Medium |

#### TC-AS-008: Submit Quiz - Auto-Grading (PASS)
| Field | Value |
|-------|-------|
| **Preconditions** | Quiz attempt with all questions answered correctly; passingScore 70% |
| **Steps** | 1. Click "Submit Assessment"<br>2. Confirm in modal<br>3. Observe result page |
| **Expected** | Status: PASSED; score >= passingScore; gradedAt set; redirect to result page |
| **Priority** | Critical |

#### TC-AS-009: Submit Quiz - Auto-Grading (FAIL)
| Field | Value |
|-------|-------|
| **Preconditions** | Quiz attempt with score < passingScore |
| **Steps** | 1. Submit assessment |
| **Expected** | Status: FAILED; score < passingScore; "Retake Assessment" button shown |
| **Priority** | Critical |

#### TC-AS-010: Submit Quiz - Time Limit Exceeded
| Field | Value |
|-------|-------|
| **Preconditions** | Quiz with timeLimit; wait for timer to expire |
| **Steps** | 1. Wait for timer to reach 0<br>2. Observe auto-submit |
| **Expected** | Auto-submits with status FAILED, score 0; redirects to result page |
| **Priority** | Critical |

#### TC-AS-011: Submit Assignment/Project - Manual Grading Flow
| Field | Value |
|-------|-------|
| **Preconditions** | Assessment type ASSIGNMENT or PROJECT; student submitted |
| **Steps** | 1. Student submits<br>2. Admin grades via admin panel (TBD)<br>3. Student views result |
| **Expected** | Status: SUBMITTED initially; after grading: GRADED/PASSED/FAILED with score |
| **Priority** | High |

#### TC-AS-012: View Results - Quiz Review
| Field | Value |
|-------|-------|
| **Preconditions** | Completed quiz attempt (PASSED or FAILED) |
| **Steps** | 1. Navigate to `/assessments/{id}/result/{attemptId}`<br>2. Review each question |
| **Expected** | Shows score, status, time spent; question review with user answer vs correct answer; correct/incorrect badges |
| **Priority** | Critical |

#### TC-AS-013: View Results - Assignment Feedback
| Field | Value |
|-------|-------|
| **Preconditions** | Graded assignment attempt |
| **Steps** | 1. View result page |
| **Expected** | Shows score and grader feedback |
| **Priority** | High |

#### TC-AS-014: Retake Failed Quiz
| Field | Value |
|-------|-------|
| **Preconditions** | Failed quiz attempt |
| **Steps** | 1. Click "Retake Assessment"<br>2. New attempt created<br>3. Take and submit |
| **Expected** | New attempt created; previous attempt preserved; can retake |
| **Priority** | High |

#### TC-AS-015: Assessment Access - Unpublished Course
| Field | Value |
|-------|-------|
| **Preconditions** | Assessment in unpublished course |
| **Steps** | 1. Attempt to start assessment |
| **Expected** | 403 Forbidden |
| **Priority** | High |

#### TC-AS-016: Assessment Access - Unauthenticated
| Field | Value |
|-------|-------|
| **Preconditions** | Not logged in |
| **Steps** | 1. Navigate to assessment take page |
| **Expected** | Redirect to login with redirect parameter |
| **Priority** | Critical |

---

### 3.2 Certificate System (TASK-033)

#### TC-CERT-001: Auto-Certificate on Course Completion
| Field | Value |
|-------|-------|
| **Preconditions** | Student enrolled; all lessons completed (100% progress); all assessments PASSED |
| **Steps** | 1. Submit final passing assessment<br>2. Check certificate library |
| **Expected** | Certificate auto-generated with format ERV-YYYY-XXXXXXXX; notification created; appears in library |
| **Priority** | Critical |

#### TC-CERT-002: Auto-Certificate - Not Eligible (Incomplete Progress)
| Field | Value |
|-------|-------|
| **Preconditions** | Student passed all assessments but progress < 100% |
| **Steps** | 1. Pass final assessment |
| **Expected** | No certificate issued; eligibility check returns false |
| **Priority** | High |

#### TC-CERT-003: Auto-Certificate - Not Eligible (Failed Assessment)
| Field | Value |
|-------|-------|
| **Preconditions** | Student has 100% progress but one assessment FAILED |
| **Steps** | 1. Check eligibility |
| **Expected** | No certificate issued |
| **Priority** | High |

#### TC-CERT-004: Auto-Certificate - Duplicate Prevention
| Field | Value |
|-------|-------|
| **Preconditions** | Student already has certificate for course |
| **Steps** | 1. Re-check eligibility (e.g., retake assessment) |
| **Expected** | No duplicate certificate created |
| **Priority** | High |

#### TC-CERT-005: Admin Manual Certificate - With Course
| Field | Value |
|-------|-------|
| **Preconditions** | Admin user; target student completed course and passed assessments |
| **Steps** | 1. POST /api/certificates with userId, courseId<br>2. Verify certificate created |
| **Expected** | Certificate issued; issuedBy set to admin; issuedWithoutCourse=false; notification sent |
| **Priority** | Critical |

#### TC-CERT-006: Admin Manual Certificate - Without Course (Standalone)
| Field | Value |
|-------|-------|
| **Preconditions** | Admin user |
| **Steps** | 1. POST /api/certificates with userId, issuedWithoutCourse=true<br>2. No courseId provided |
| **Expected** | Certificate issued with courseId=null; issuedWithoutCourse=true |
| **Priority** | Critical |

#### TC-CERT-007: Admin Manual Certificate - Custom Certificate Number
| Field | Value |
|-------|-------|
| **Preconditions** | Admin user |
| **Steps** | 1. POST /api/certificates with custom certificateNumber |
| **Expected** | Certificate uses custom number; validates format ERV-YYYY-XXXXXXXX |
| **Priority** | Medium |

#### TC-CERT-008: Admin Manual Certificate - Duplicate Custom Number
| Field | Value |
|-------|-------|
| **Preconditions** | Certificate number already exists |
| **Steps** | 1. Attempt to issue with same number |
| **Expected** | 409 Conflict error |
| **Priority** | High |

#### TC-CERT-009: Certificate Library - Student View
| Field | Value |
|-------|-------|
| **Preconditions** | Student with multiple certificates (course + standalone) |
| **Steps** | 1. Navigate to `/certificates` |
| **Expected** | Grid layout; shows course thumbnail, title, issue date, certificate number; pagination if >12 |
| **Priority** | Critical |

#### TC-CERT-010: Certificate Library - Empty State
| Field | Value |
|-------|-------|
| **Preconditions** | Student with no certificates |
| **Steps** | 1. Navigate to `/certificates` |
| **Expected** | Empty state with illustration, message, "Browse Courses" CTA |
| **Priority** | High |

#### TC-CERT-011: Certificate Detail View
| Field | Value |
|-------|-------|
| **Preconditions** | Valid certificate ID |
| **Steps** | 1. Navigate to `/certificates/{certificateId}` |
| **Expected** | Full certificate display: header, title, recipient, details grid, QR code, verification URL, share buttons, download placeholder |
| **Priority** | Critical |

#### TC-CERT-012: Certificate Detail - QR Code Generation
| Field | Value |
|-------|-------|
| **Preconditions** | Certificate detail page loaded |
| **Steps** | 1. Observe QR code image |
| **Expected** | QR code loads from api.qrserver.com with verification URL encoded; "Scan to verify" label |
| **Priority** | Critical |

#### TC-CERT-013: Certificate Detail - Copy Verification URL
| Field | Value |
|-------|-------|
| **Preconditions** | Certificate detail page |
| **Steps** | 1. Click copy icon next to verification URL |
| **Expected** | URL copied to clipboard; toast/alert confirmation |
| **Priority** | High |

#### TC-CERT-014: Public Verification - Valid Certificate
| Field | Value |
|-------|-------|
| **Preconditions** | Valid certificate with verifiedAt set |
| **Steps** | 1. Navigate to `/verify/{certificateNumber}` |
| **Expected** | Shows "Valid Certificate" badge; certificate details (name, course, issue date, issuer); green verification card |
| **Priority** | Critical |

#### TC-CERT-015: Public Verification - Invalid Certificate
| Field | Value |
|-------|-------|
| **Preconditions** | Non-existent or revoked certificate number |
| **Steps** | 1. Navigate to `/verify/{invalidNumber}` |
| **Expected** | Shows "Invalid Certificate" badge; error message; no certificate details exposed |
| **Priority** | Critical |

#### TC-CERT-016: Public Verification - Revoked Certificate (verifiedAt null)
| Field | Value |
|-------|-------|
| **Preconditions** | Certificate with verifiedAt = null |
| **Steps** | 1. Navigate to verification page |
| **Expected** | Shows invalid (valid=false) |
| **Priority** | High |

#### TC-CERT-017: Certificate API - Student Can Only See Own
| Field | Value |
|-------|-------|
| **Preconditions** | Student user; other students have certificates |
| **Steps** | 1. GET /api/certificates |
| **Expected** | Returns only authenticated user's certificates |
| **Priority** | Critical |

#### TC-CERT-018: Certificate API - Admin Can See All
| Field | Value |
|-------|-------|
| **Preconditions** | Admin user |
| **Steps** | 1. GET /api/certificates?userId={otherUserId} |
| **Expected** | Returns specified user's certificates |
| **Priority** | High |

---

### 3.3 Course Player (TASK-030/031)

#### TC-CP-001: Course Catalog - Load and Display
| Field | Value |
|-------|-------|
| **Preconditions** | Published courses exist |
| **Steps** | 1. Navigate to `/courses` |
| **Expected** | Grid of course cards (1 col mobile, 2 tablet, 3 desktop); shows thumbnail, title, category, level, duration, enrollment count |
| **Priority** | Critical |

#### TC-CP-002: Course Catalog - Search
| Field | Value |
|-------|-------|
| **Preconditions** | Courses with searchable titles/descriptions |
| **Steps** | 1. Type in search box<br>2. Submit |
| **Expected** | Filters courses client-side + server-side; URL updates with search param |
| **Priority** | High |

#### TC-CP-003: Course Catalog - Category Filter
| Field | Value |
|-------|-------|
| **Preconditions** | Multiple categories with courses |
| **Steps** | 1. Select category from dropdown |
| **Expected** | Filters courses; URL updates; can combine with search |
| **Priority** | High |

#### TC-CP-004: Course Catalog - Level Filter
| Field | Value |
|-------|-------|
| **Preconditions** | Courses at different levels |
| **Steps** | 1. Select level from dropdown |
| **Expected** | Filters courses; badge colors match level (green/yellow/red) |
| **Priority** | High |

#### TC-CP-005: Course Catalog - Pagination
| Field | Value |
|-------|-------|
| **Preconditions** | >12 courses |
| **Steps** | 1. Click Next/Previous<br>2. Verify page number |
| **Expected** | Loads next/prev page; page counter updates; buttons disabled at boundaries |
| **Priority** | High |

#### TC-CP-006: Course Catalog - Responsive Grid
| Field | Value |
|-------|-------|
| **Preconditions** | Various viewport sizes |
| **Steps** | 1. Test at 320px, 768px, 1024px, 1440px |
| **Expected** | 1 col (<640px), 2 col (640-1024px), 3 col (>1024px) |
| **Priority** | High |

#### TC-CP-007: Course Detail - Load and Display
| Field | Value |
|-------|-------|
| **Preconditions** | Published course with sections, lessons, assessments |
| **Steps** | 1. Navigate to `/courses/{courseId}` |
| **Expected** | Hero with thumbnail, title, description, meta (duration, lessons, students, assessments); curriculum accordion; enrollment sidebar |
| **Priority** | Critical |

#### TC-CP-008: Course Detail - Curriculum Accordion
| Field | Value |
|-------|-------|
| **Preconditions** | Course with multiple sections |
| **Steps** | 1. Click section headers to expand/collapse |
| **Expected** | Smooth animation; shows lessons with status icons (locked/available/completed/current); free preview badges |
| **Priority** | High |

#### TC-CP-009: Course Detail - Enrollment Flow
| Field | Value |
|-------|-------|
| **Preconditions** | Student not enrolled |
| **Steps** | 1. Click "Enroll Now"<br>2. Verify redirect to `/learn/{courseId}` |
| **Expected** | Enrollment created; progress 0%; redirect to player |
| **Priority** | Critical |

#### TC-CP-010: Course Detail - Continue Learning
| Field | Value |
|-------|-------|
| **Preconditions** | Student enrolled with progress |
| **Steps** | 1. Click "Continue Learning" |
| **Expected** | Redirects to `/learn/{courseId}` (first incomplete lesson) |
| **Priority** | High |

#### TC-CP-011: Course Player - Sidebar Navigation (Desktop)
| Field | Value |
|-------|-------|
| **Preconditions** | Enrolled student at `/learn/{courseId}/{lessonId}`; viewport >=1024px |
| **Steps** | 1. Observe sidebar open by default<br>2. Expand/collapse sections<br>3. Click lesson links |
| **Expected** | Sidebar fixed left (w-72); progress bar at top; sections expandable; lesson status icons; current lesson highlighted; locked lessons disabled |
| **Priority** | Critical |

#### TC-CP-012: Course Player - Sidebar Navigation (Mobile)
| Field | Value |
|-------|-------|
| **Preconditions** | Enrolled student; viewport <1024px |
| **Steps** | 1. Observe mobile header with hamburger menu<br>2. Click to open drawer<br>3. Navigate lessons |
| **Expected** | Drawer slides in from left; overlay backdrop; closes on link click or backdrop tap; progress bar in mobile header |
| **Priority** | Critical |

#### TC-CP-013: Lesson Page - Video Playback
| Field | Value |
|-------|-------|
| **Preconditions** | Lesson with YouTube/Vimeo video |
| **Steps** | 1. Load lesson page<br>2. Play video |
| **Expected** | Embedded iframe loads; lazy loading; aspect-ratio maintained; fullscreen works |
| **Priority** | Critical |

#### TC-CP-014: Lesson Page - Markdown Content Rendering
| Field | Value |
|-------|-------|
| **Preconditions** | Lesson with markdown content |
| **Steps** | 1. Load lesson page |
| **Expected** | Renders basic markdown (bold, italic, code, paragraphs, line breaks); prose styling |
| **Priority** | High |

#### TC-CP-015: Lesson Page - Mark Complete
| Field | Value |
|-------|-------|
| **Preconditions** | Incomplete lesson |
| **Steps** | 1. Click "Mark Complete"<br>2. Observe progress update |
| **Expected** | API call succeeds; lesson marked completed; auto-advances to next lesson; progress recalculated |
| **Priority** | Critical |

#### TC-CP-016: Lesson Page - Navigation Buttons
| Field | Value |
|-------|-------|
| **Preconditions** | Lesson in middle of course |
| **Steps** | 1. Click Previous/Next<br>2. Test at first/last lesson |
| **Expected** | Navigates correctly; disabled at boundaries; shows lesson titles in breadcrumb |
| **Priority** | High |

#### TC-CP-017: Progress Tracking - Lesson Completion
| Field | Value |
|-------|-------|
| **Preconditions** | Course with multiple lessons |
| **Steps** | 1. Complete several lessons<br>2. Check sidebar and course detail |
| **Expected** | Progress percentage updates in sidebar, course detail, dashboard; completed lessons show check icon |
| **Priority** | Critical |

#### TC-CP-018: Progress Tracking - Resume
| Field | Value |
|-------|-------|
| **Preconditions** | Student partially through course |
| **Steps** | 1. Leave and return to `/learn/{courseId}` |
| **Expected** | Redirects to first incomplete lesson (or current) |
| **Priority** | High |

#### TC-CP-019: Free Preview Lessons
| Field | Value |
|-------|-------|
| **Preconditions** | Course with isFree lessons; student not enrolled |
| **Steps** | 1. Navigate to free lesson from course detail |
| **Expected** | Accessible without enrollment; shows "Free Preview" badge |
| **Priority** | High |

#### TC-CP-020: Course Player - Responsive Layout
| Field | Value |
|-------|-------|
| **Preconditions** | Various viewport sizes |
| **Steps** | 1. Test at 320px, 768px, 1024px, 1440px |
| **Expected** | Sidebar: drawer on mobile, fixed on desktop; content area full width on mobile, lg:pl-72 on desktop; video responsive |
| **Priority** | High |

---

### 3.4 Accessibility Tests

| Test ID | Description | Standard |
|---------|-------------|----------|
| TC-A11Y-001 | Keyboard navigation: assessment take page (Tab through questions, options, buttons) | WCAG 2.1.1 |
| TC-A11Y-002 | Screen reader labels: quiz options (RadioGroup with proper labels) | WCAG 4.1.2 |
| TC-A11Y-003 | Focus management: course player sidebar (focus trap in mobile drawer) | WCAG 2.4.3 |
| TC-A11Y-004 | Color contrast: PASSED/FAILED badges (green/red on white) | WCAG 1.4.3 |
| TC-A11Y-005 | ARIA labels: question navigation buttons (aria-label="Question N") | WCAG 1.3.1 |
| TC-A11Y-006 | Heading hierarchy: all pages (h1 → h2 → h3) | WCAG 1.3.1 |
| TC-A11Y-007 | Live regions: timer countdown announcement | WCAG 4.1.3 |
| TC-A11Y-008 | Form labels: all inputs have associated labels | WCAG 1.3.1 |

---

### 3.5 Responsive Tests

| Viewport | Pages to Test |
|----------|---------------|
| 320px (Mobile) | Course catalog, course detail, course player, assessment take, result, certificates, verification |
| 768px (Tablet) | Same as above |
| 1024px (Desktop) | Same as above |
| 1440px (Large Desktop) | Same as above |

**Key Breakpoints to Verify:**
- Course catalog grid: 1/2/3 columns
- Course player sidebar: drawer ↔ fixed
- Assessment question cards: stack on mobile
- Certificate grid: 1/2/3 columns
- Navigation: hamburger on mobile

---

### 3.6 Automated Test Coverage (Existing)

| Area | Test File | Coverage |
|------|-----------|----------|
| Utils (cn) | `src/lib/utils/cn.test.ts` | Basic utility |
| Assessment Grading | **MISSING** | Need unit tests for auto-grading logic |
| Certificate Number Gen | **MISSING** | Need unit tests for generateCertificateNumber |
| Assessment Submission | **MISSING** | Need integration tests |
| Certificate Eligibility | **MISSING** | Need integration tests |

---

## 4. Test Execution Schedule

| Phase | Activity | Duration |
|-------|----------|----------|
| 1 | Test Plan Review & Setup | 1 day |
| 2 | Automated Test Development | 3 days |
| 3 | Manual Test Execution | 2 days |
| 4 | Accessibility Testing | 1 day |
| 5 | Responsive Testing | 1 day |
| 6 | Defect Reporting & Retesting | 2 days |
| 7 | Test Report & Sign-off | 1 day |

**Total Estimated:** 11 days

---

## 5. Entry Criteria

- [ ] Code deployed to preview environment
- [ ] Test users created (student, admin)
- [ ] Test courses with assessments configured
- [ ] Database seeded with test data
- [ ] API endpoints responding

---

## 6. Exit Criteria

- [ ] All Critical priority tests: PASS
- [ ] All High priority tests: PASS or documented known issues
- [ ] No Critical/High severity defects open
- [ ] Accessibility: No WCAG 2.1 AA violations
- [ ] Responsive: No layout breakage at defined breakpoints
- [ ] Automated tests: >80% coverage for new business logic
- [ ] Test report delivered with evidence

---

## 7. Defect Severity Definitions

| Severity | Definition | SLA |
|----------|------------|-----|
| **Critical** | System crash, data loss, security breach, core feature broken | Fix immediately |
| **High** | Major feature impaired, workaround exists | Fix before release |
| **Medium** | Minor feature issue, cosmetic, partial workaround | Fix in next sprint |
| **Low** | Enhancement, minor cosmetic | Backlog |

---

## 8. Risk Assessment

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Timer auto-submit flakiness | High | Medium | Test with mocked timers |
| QR code external dependency | Medium | Low | Mock in tests; fallback UI |
| Manual grading flow incomplete | High | High | Mark as known limitation |
| PDF generation not implemented | Medium | High | Document as placeholder |
| Markdown XSS risk | High | Low | Sanitize output; test XSS payloads |

---

## 9. Traceability Matrix

| Requirement | Test Cases |
|-------------|------------|
| Assessment auto-grading | TC-AS-008, TC-AS-009, TC-AS-010 |
| Manual grading flow | TC-AS-011 |
| Question review | TC-AS-012 |
| Certificate auto-issue | TC-CERT-001 to TC-CERT-004 |
| Certificate manual issue | TC-CERT-005 to TC-CERT-008 |
| Certificate library | TC-CERT-009, TC-CERT-010 |
| Certificate detail + QR | TC-CERT-011 to TC-CERT-013 |
| Public verification | TC-CERT-014 to TC-CERT-016 |
| Course catalog | TC-CP-001 to TC-CP-006 |
| Course detail | TC-CP-007 to TC-CP-010 |
| Course player | TC-CP-011 to TC-CP-020 |

---

## 10. Approval

| Role | Name | Signature | Date |
|------|------|-----------|------|
| QA Engineer | ERVION QA Agent | | 2026-12-17 |
| Build Coordinator | | | |
| Project Owner | | | |

---

*End of Test Plan*