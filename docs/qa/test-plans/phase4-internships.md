# Phase 4: Internship Listing, Application, and Admin Review - Test Plan

**Document Version:** 1.0  
**Date:** 2026-12-17  
**QA Engineer:** ERVION QA Team  
**Related Tasks:** TASK-040, TASK-041, TASK-042

---

## 1. Overview

This test plan covers the verification of Phase 4 internship features for the ERVION platform:

| Task ID | Feature Area | Description |
|---------|--------------|-------------|
| TASK-040 | Internship Listing | Public listing with filters, detail page, search, pagination, admin CRUD |
| TASK-041 | Application Workflow | Student application with profile auto-fill, custom questions, resume upload, status tracking |
| TASK-042 | Admin Application Review | Review queue, detail view, status transitions, bulk actions, notifications |

---

## 2. Test Environment

| Component | Version/Details |
|-----------|-----------------|
| Frontend | Next.js 15, React 19, Tailwind CSS |
| Backend | Next.js API Routes, Prisma ORM |
| Database | PostgreSQL (Supabase) |
| Auth | Supabase Auth |
| Storage | Supabase Storage (resume uploads) |
| Test Frameworks | Vitest (unit/integration), Playwright (E2E), React Testing Library (components) |
| CI | GitHub Actions |

**Test Environments:**
- Local Development: `http://localhost:3000`
- Preview: Vercel PR deployments
- Production: `https://ervion.tech` (post-approval)

---

## 3. Test Data Requirements

### 3.1 User Accounts
| Role | Email | Purpose |
|------|-------|---------|
| Student (no applications) | `student1@test.ervion` | Apply to internships, track status |
| Student (has applications) | `student2@test.ervion` | Test status tracking, withdraw |
| Admin | `admin@test.ervion` | Manage internships, review applications |

### 3.2 Internship Test Data
| Field | Values |
|-------|--------|
| Titles | "Frontend Developer Intern", "Data Science Intern", "DevOps Intern", "UX Design Intern" |
| Types | REMOTE, ONSITE, HYBRID |
| Locations | "Bangalore, India", "Remote", "Hyderabad, India", "Pune, India" |
| Durations | "3 months", "6 months", "4 months" |
| Stipends | "₹10,000/month", "₹15,000/month", "Unpaid" |
| Statuses | Published (isPublished=true), Draft (isPublished=false) |
| Deadlines | Past, Today, Future (7 days), Future (30 days) |

### 3.3 Resume Test Files
| File | Type | Size | Expected Result |
|------|------|------|-----------------|
| `resume.pdf` | PDF | 2MB | Accept |
| `resume.docx` | DOCX | 3MB | Accept |
| `resume.txt` | TXT | 1MB | Reject (invalid type) |
| `large_resume.pdf` | PDF | 6MB | Reject (exceeds 5MB) |
| `corrupt.pdf` | PDF | 1MB | Reject (corrupt/malformed) |

---

## 4. Test Cases

### 4.1 TASK-040: Internship Listing (Public & Admin)

#### 4.1.1 Public Internship Listing Page (`/internships`)

| Test ID | Description | Preconditions | Steps | Expected Result |
|---------|-------------|---------------|-------|-----------------|
| INT-001 | Page loads without authentication | None | 1. Navigate to `/internships`<br>2. Observe page load | Page loads, shows internship listing (or empty state), no redirect to login |
| INT-002 | Lists only published internships | DB has 3 published, 2 draft internships | 1. Navigate to `/internships`<br>2. Count displayed internships | Only 3 published internships shown |
| INT-003 | Internship card displays correct info | Published internships exist | 1. Navigate to `/internships`<br>2. Inspect each card | Each card shows: title, company, type badge, location, duration, stipend, deadline |
| INT-004 | Filter by location | Multiple internships with different locations | 1. Select location filter "Bangalore"<br>2. Apply filter | Only Bangalore internships shown |
| INT-005 | Filter by type (Remote/Onsite/Hybrid) | Multiple internships with different types | 1. Select type filter "REMOTE"<br>2. Apply filter | Only remote internships shown |
| INT-006 | Filter by skills/requirements | Internships with various requirements | 1. Enter "React" in skills filter<br>2. Apply filter | Internships requiring React shown |
| INT-007 | Filter by duration | Internships with different durations | 1. Select "3 months" duration filter<br>2. Apply filter | Only 3-month internships shown |
| INT-008 | Filter by deadline | Internships with past/future deadlines | 1. Select "Upcoming week" deadline filter<br>2. Apply filter | Only internships with deadline within 7 days shown |
| INT-009 | Combined filters work together | Multiple filters available | 1. Apply location + type filters simultaneously<br>2. Observe results | Results match ALL selected filters (AND logic) |
| INT-010 | Clear filters resets to all | Filters applied | 1. Click "Clear filters"<br>2. Observe results | All published internships shown |
| INT-011 | Search by keyword | Internships with searchable titles/companies | 1. Enter "Frontend" in search<br>2. Submit search | Internships with "Frontend" in title/company shown |
| INT-012 | Pagination works (10 per page) | >10 published internships | 1. Navigate to page 2<br>2. Verify different internships shown | Page 2 shows internships 11-20 |
| INT-013 | Pagination preserves filters | Filters applied, >10 results | 1. Apply filter<br>2. Go to page 2<br>3. Verify filter still applied | Filter persists across pagination |
| INT-014 | Empty state when no internships | No published internships | 1. Ensure DB has 0 published internships<br>2. Navigate to `/internships` | Friendly empty state with CTA to check later |
| INT-015 | Empty state when filters yield no results | Filters applied, no matches | 1. Apply filter with no matches<br>2. Observe | "No internships found" message with clear filters option |
| INT-016 | Responsive: Mobile (320px) | Page loaded | 1. Resize to 320px<br>2. Verify layout | Single column, filters in drawer/modal, cards stacked |
| INT-017 | Responsive: Tablet (768px) | Page loaded | 1. Resize to 768px<br>2. Verify layout | 2-column grid, filters sidebar or top bar |
| INT-018 | Responsive: Desktop (1024px+) | Page loaded | 1. Resize to 1440px<br>2. Verify layout | 3-4 column grid, sidebar filters |

#### 4.1.2 Internship Detail Page (`/internships/[id]`)

| Test ID | Description | Preconditions | Steps | Expected Result |
|---------|-------------|---------------|-------|-----------------|
| INT-020 | Detail page loads for published internship | Published internship exists | 1. Click internship card<br>2. Observe detail page | Full details shown: description, requirements, company info, deadline, apply button |
| INT-021 | 404 for unpublished internship | Draft internship exists | 1. Navigate directly to `/internships/{draft-id}`<br>2. Observe | 404 page or redirect to listing |
| INT-022 | 404 for non-existent ID | None | 1. Navigate to `/internships/invalid-uuid`<br>2. Observe | 404 page |
| INT-023 | Requirements displayed as list | Internship has requirements array | 1. View detail page<br>2. Check requirements section | Each requirement as bullet point |
| INT-024 | Company info displayed | Internship has companyName, companyLogo | 1. View detail page<br>2. Check company section | Company name, logo (if present) shown |
| INT-025 | Apply button visible for students | Authenticated student | 1. Login as student<br>2. View detail page | "Apply Now" button visible |
| INT-026 | Apply button hidden for unauthenticated | Not logged in | 1. View detail page as guest<br>2. Check apply area | "Login to apply" or button redirects to login |
| INT-027 | Apply button hidden for admins | Authenticated admin | 1. Login as admin<br>2. View detail page | No apply button (admins manage, don't apply) |
| INT-028 | Deadline warning when approaching | Deadline within 3 days | 1. View internship with near deadline | Visual warning: "Deadline in X days" |
| INT-029 | Expired internship shows status | Deadline passed | 1. View internship with past deadline | "Application closed" badge, apply disabled |

#### 4.1.3 Admin Internship CRUD (`/admin/internships`)

| Test ID | Description | Preconditions | Steps | Expected Result |
|---------|-------------|---------------|-------|-----------------|
| INT-040 | Admin listing page accessible | Authenticated admin | 1. Navigate to `/admin/internships`<br>2. Observe | Table/list of ALL internships (published + draft) |
| INT-041 | Admin sees draft and published | Mixed internships in DB | 1. Check admin listing | Both draft and published shown with status badges |
| INT-042 | Create new internship | Admin on listing page | 1. Click "Create Internship"<br>2. Fill all required fields<br>3. Submit | Internship created as draft, appears in list |
| INT-043 | Create validation - required fields | Create form open | 1. Submit empty form<br>2. Observe errors | Validation errors for: title, companyName, location, type, duration, description |
| INT-044 | Create validation - deadline format | Create form open | 1. Enter invalid date<br>2. Submit | Date format validation error |
| INT-045 | Edit existing internship | Internship exists | 1. Click edit on an internship<br>2. Modify title<br>3. Save | Changes persisted, updated in list |
| INT-046 | Publish/unpublish toggle | Draft internship exists | 1. Click publish toggle<br>2. Verify | isPublished flips, badge updates, appears/disappears from public listing |
| INT-047 | Delete internship (with confirmation) | Draft internship exists | 1. Click delete<br>2. Confirm in modal | Internship removed from DB and list |
| INT-048 | Cannot delete internship with applications | Published internship with applications | 1. Attempt delete<br>2. Observe | Delete blocked or soft-delete with warning |
| INT-049 | Admin listing pagination | >20 internships | 1. Navigate pages | Pagination works |
| INT-050 | Admin listing search | Internships exist | 1. Search by title/company | Filtered results |

---

### 4.2 TASK-041: Application Workflow (Student)

#### 4.2.1 Application Form (`/internships/[id]/apply`)

| Test ID | Description | Preconditions | Steps | Expected Result |
|---------|-------------|---------------|-------|-----------------|
| APP-001 | Apply page accessible to authenticated students | Logged in student, published internship | 1. Click "Apply Now" on detail page<br>2. Observe form | Multi-step form loads: Profile Review → Custom Questions → Resume Upload → Review & Submit |
| APP-002 | Redirect to login if not authenticated | Not logged in | 1. Navigate to `/internships/{id}/apply`<br>2. Observe | Redirect to `/login?redirect=/internships/{id}/apply` |
| APP-003 | Step 1: Profile auto-filled from user profile | Student has complete profile | 1. Open apply form<br>2. Check Step 1 | Full name, email, education, skills pre-filled from profile |
| APP-004 | Step 1: Profile editable | Student on Step 1 | 1. Modify a field<br>2. Continue | Changes saved to application (not profile) |
| APP-005 | Step 1: Incomplete profile shows warning | Student missing education/skills | 1. Open apply form<br>2. Check Step 1 | Warning banner: "Complete your profile for better chances" |
| APP-006 | Step 2: Custom questions displayed | Internship has custom questions (JSON) | 1. Navigate to Step 2<br>2. Observe | Questions rendered with appropriate input types (text, textarea, select) |
| APP-007 | Step 2: Required questions validated | Custom questions marked required | 1. Leave required question empty<br>2. Try to continue | Validation error, cannot proceed |
| APP-008 | Step 3: Resume upload - drag and drop | On Step 3 | 1. Drag PDF file to drop zone<br>2. Observe | File accepted, preview shown, file name displayed |
| APP-009 | Resume upload - click to browse | On Step 3 | 1. Click "Choose file"<br>2. Select PDF | File accepted, preview shown |
| APP-010 | Resume validation - accepts PDF | Valid PDF file | 1. Upload `resume.pdf` (2MB)<br>2. Continue | Accepted, no error |
| APP-011 | Resume validation - accepts DOCX | Valid DOCX file | 1. Upload `resume.docx` (3MB)<br>2. Continue | Accepted, no error |
| APP-012 | Resume validation - rejects TXT | TXT file | 1. Upload `resume.txt`<br>2. Observe | Error: "Only PDF and DOCX files allowed" |
| APP-013 | Resume validation - rejects >5MB | PDF file 6MB | 1. Upload `large_resume.pdf`<br>2. Observe | Error: "File size must not exceed 5MB" |
| APP-014 | Resume validation - rejects corrupt file | Corrupt PDF | 1. Upload `corrupt.pdf`<br>2. Observe | Error: "Invalid file format" |
| APP-015 | Resume upload - only one file allowed | On Step 3 | 1. Upload first file<br>2. Try to upload second | Second file replaces first or error shown |
| APP-016 | Step 4: Review shows all entered data | Completed Steps 1-3 | 1. Navigate to Step 4<br>2. Observe | Summary of profile, answers, resume filename shown |
| APP-017 | Step 4: Can go back and edit | On Step 4 | 1. Click "Back" to Step 2<br>2. Modify answer<br>3. Continue to Step 4 | Changes reflected in review |
| APP-018 | Submit creates application record | Valid form completed | 1. Click "Submit Application"<br>2. Observe | Success message, redirect to dashboard/applications, record in DB |
| APP-019 | Duplicate application prevented | Student already applied to this internship | 1. Try to apply again<br>2. Observe | Error: "You have already applied to this internship" or redirect to existing application |
| APP-020 | Application status initially SUBMITTED | Application just created | 1. Check DB/application list | Status = SUBMITTED, submittedAt = now |
| APP-021 | Resume uploaded to Supabase Storage | Application submitted with resume | 1. Check storage bucket<br>2. Verify file exists | File in `internship-resumes/{userId}/{timestamp}-{filename}` |
| APP-022 | Resume URL stored in application record | Application submitted | 1. Check DB `resumeUrl` field | Valid Supabase Storage URL |
| APP-023 | Custom answers stored as JSON | Application with custom questions submitted | 1. Check DB `customAnswers` field | JSON object with question IDs as keys |
| APP-024 | Form accessible: keyboard navigation | Apply form loaded | 1. Tab through all fields<br>2. Use Enter/Space for buttons | All interactive elements reachable, logical order |
| APP-025 | Form accessible: screen reader labels | Apply form loaded | 1. Test with NVDA/VoiceOver<br>2. Check labels | All inputs have associated labels, required announced |
| APP-026 | File upload accessible: drag-drop + button | On Step 3 | 1. Test keyboard file selection<br>2. Test screen reader | Both methods work, drop zone has ARIA label |
| APP-027 | Mobile responsive: Step indicator | Mobile viewport (320px) | 1. Open apply form<br>2. Check step indicator | Horizontal stepper or vertical with progress |
| APP-028 | Mobile responsive: Form fields stack | Mobile viewport | 1. Check each step | Single column, full-width inputs |
| APP-029 | Mobile responsive: File upload | Mobile viewport | 1. Test file selection | Native file picker opens |

#### 4.2.2 Student Dashboard - Application Tracking (`/dashboard` → Applications tab)

| Test ID | Description | Preconditions | Steps | Expected Result |
|---------|-------------|---------------|-------|-----------------|
| APP-040 | Applications tab shows user's applications | Student has applications | 1. Go to dashboard<br>2. Click "Applications" tab | List of applications with: title, company, status, applied date |
| APP-041 | Empty state when no applications | Student has 0 applications | 1. Click Applications tab | "No applications yet" with link to browse internships |
| APP-042 | Status badge colors match status | Applications with various statuses | 1. Check status badges | SUBMITTED=blue, UNDER_REVIEW=blue, SHORTLISTED=green, INTERVIEW_SCHEDULED=purple, OFFERED=green, REJECTED=red, WITHDRAWN=gray |
| APP-043 | Click application shows detail view | Has applications | 1. Click an application card | Detail modal/page with: internship info, status timeline, cover letter, resume link, withdraw button (if applicable) |
| APP-044 | Status timeline shows history | Application with status changes | 1. Open application detail<br>2. Check timeline | Chronological list: Submitted → Under Review → etc. with timestamps |
| APP-045 | Withdraw option for SUBMITTED/UNDER_REVIEW | Application in SUBMITTED status | 1. Open detail<br>2. Click "Withdraw"<br>3. Confirm | Status changes to WITHDRAWN, button disabled, timestamp recorded |
| APP-046 | Withdraw disabled for advanced statuses | Application in SHORTLISTED+ | 1. Open detail for SHORTLISTED app<br>2. Check withdraw button | Button hidden or disabled with tooltip |
| APP-047 | Resume download link works | Application with resume | 1. Click resume link in detail<br>2. Observe | File downloads or opens in new tab |
| APP-048 | Real-time status updates (optional) | Application status changed by admin | 1. Keep dashboard open<br>2. Admin updates status | Status updates without refresh (if WebSocket/polling implemented) |

---

### 4.3 TASK-042: Admin Application Review

#### 4.3.1 Admin Review Queue (`/admin/applications`)

| Test ID | Description | Preconditions | Steps | Expected Result |
|---------|-------------|---------------|-------|-----------------|
| ADM-001 | Review queue accessible to admins | Authenticated admin | 1. Navigate to `/admin/applications`<br>2. Observe | Table of all applications with: student name, internship, status, applied date |
| ADM-002 | Filter by internship | Multiple internships with applications | 1. Select internship filter<br>2. Apply | Only applications for that internship shown |
| ADM-003 | Filter by status | Applications in various statuses | 1. Select "SUBMITTED" filter<br>2. Apply | Only SUBMITTED applications shown |
| ADM-004 | Filter by date range | Applications over time | 1. Set date range (last 7 days)<br>2. Apply | Applications within range shown |
| ADM-005 | Combined filters | Multiple filters available | 1. Apply internship + status filters | Results match ALL filters |
| ADM-006 | Search by student name/email | Applications exist | 1. Search "john"<br>2. Observe | Matching student applications shown |
| ADM-007 | Sort by applied date (newest first) | Multiple applications | 1. Click "Applied Date" column header | Sorts descending by default |
| ADM-008 | Sort by status | Multiple applications | 1. Click "Status" column header | Groups by status |
| ADM-009 | Pagination (25 per page) | >25 applications | 1. Navigate pages | Pagination works |
| ADM-010 | Responsive: Mobile horizontal scroll | Mobile viewport | 1. View table on 320px | Horizontal scroll with sticky first column |
| ADM-011 | Responsive: Tablet condensed | Tablet viewport (768px) | 1. View table | Condensed columns, priority info visible |

#### 4.3.2 Application Detail View (Admin)

| Test ID | Description | Preconditions | Steps | Expected Result |
|---------|-------------|---------------|-------|-----------------|
| ADM-020 | Click row opens detail modal/page | On review queue | 1. Click an application row | Detail view with: student profile, cover letter, custom answers, resume link, status selector |
| ADM-021 | Student profile shown | Detail view open | 1. Check student section | Name, email, education, skills, avatar |
| ADM-022 | Cover letter displayed | Application has cover letter | 1. Check cover letter section | Full cover letter text shown |
| ADM-023 | Custom answers displayed | Application has custom answers | 1. Check answers section | Question/answer pairs displayed clearly |
| ADM-024 | Resume link opens file | Application has resume | 1. Click resume link | File downloads/opens from Supabase Storage |
| ADM-025 | Current status highlighted | Detail view open | 1. Check status selector | Current status pre-selected, visual indicator |
| ADM-026 | Status dropdown shows valid transitions | Application in SUBMITTED | 1. Open status dropdown | Options: UNDER_REVIEW, REJECTED (not SHORTLISTED directly) |

#### 4.3.3 Status Transition Workflow

| Test ID | Description | Preconditions | Steps | Expected Result |
|---------|-------------|---------------|-------|-----------------|
| ADM-040 | SUBMITTED → UNDER_REVIEW | Application SUBMITTED | 1. Change status to UNDER_REVIEW<br>2. Save | Status updated, reviewedAt set, reviewedBy set to admin ID |
| ADM-041 | UNDER_REVIEW → SHORTLISTED | Application UNDER_REVIEW | 1. Change status to SHORTLISTED<br>2. Save | Status updated |
| ADM-042 | UNDER_REVIEW → REJECTED | Application UNDER_REVIEW | 1. Change status to REJECTED<br>2. Save | Status updated |
| ADM-043 | SHORTLISTED → INTERVIEW_SCHEDULED | Application SHORTLISTED | 1. Change status to INTERVIEW_SCHEDULED<br>2. Save | Status updated |
| ADM-044 | INTERVIEW_SCHEDULED → OFFERED | Application INTERVIEW_SCHEDULED | 1. Change status to OFFERED<br>2. Save | Status updated |
| ADM-045 | INTERVIEW_SCHEDULED → REJECTED | Application INTERVIEW_SCHEDULED | 1. Change status to REJECTED<br>2. Save | Status updated |
| ADM-046 | Invalid transition blocked (SUBMITTED → OFFERED) | Application SUBMITTED | 1. Attempt to select OFFERED<br>2. Save | Error: "Invalid status transition", status unchanged |
| ADM-047 | Invalid transition blocked (SHORTLISTED → SUBMITTED) | Application SHORTLISTED | 1. Attempt to select SUBMITTED<br>2. Save | Error: "Cannot revert to previous status" |
| ADM-048 | WITHDRAWN is terminal (no transitions out) | Application WITHDRAWN | 1. Attempt any status change<br>2. Save | Error: "Cannot change status of withdrawn application" |
| ADM-049 | REJECTED is terminal (no transitions out) | Application REJECTED | 1. Attempt any status change<br>2. Save | Error: "Cannot change status of rejected application" |
| ADM-050 | OFFERED is terminal (no transitions out) | Application OFFERED | 1. Attempt any status change<br>2. Save | Error: "Cannot change status of offered application" |
| ADM-051 | reviewedAt timestamp updated on each change | Status changed | 1. Change status<br>2. Check DB | reviewedAt = timestamp of latest change |
| ADM-052 | reviewedBy set to current admin | Status changed by admin | 1. Change status as admin1<br>2. Check DB | reviewedBy = admin1 ID |

#### 4.3.4 Bulk Actions

| Test ID | Description | Preconditions | Steps | Expected Result |
|---------|-------------|---------------|-------|-----------------|
| ADM-060 | Select multiple applications | Review queue with applications | 1. Check checkboxes on multiple rows<br>2. Observe bulk action bar | Bulk action bar appears with count |
| ADM-061 | Bulk: Move to UNDER_REVIEW | Multiple SUBMITTED applications selected | 1. Select "Move to Under Review"<br>2. Confirm | All selected updated to UNDER_REVIEW |
| ADM-062 | Bulk: Reject selected | Multiple SUBMITTED/UNDER_REVIEW selected | 1. Select "Reject"<br>2. Confirm | All selected updated to REJECTED |
| ADM-063 | Bulk: Shortlist selected | Multiple UNDER_REVIEW selected | 1. Select "Shortlist"<br>2. Confirm | All selected updated to SHORTLISTED |
| ADM-064 | Bulk validates transitions per application | Mixed statuses selected | 1. Select SUBMITTED + SHORTLISTED apps<br>2. Try "Shortlist" | Only valid ones processed, errors for invalid shown |
| ADM-065 | Bulk action shows progress/confirmation | Bulk action executed | 1. Execute bulk action<br>2. Observe | Toast/notification: "X applications updated" |
| ADM-066 | Select all on current page | Review queue | 1. Click "Select All" header checkbox | All 25 on page selected |
| ADM-067 | Clear selection | Applications selected | 1. Click "Clear Selection" | All checkboxes cleared |

#### 4.3.5 Notification Triggers

| Test ID | Description | Preconditions | Steps | Expected Result |
|---------|-------------|---------------|-------|-----------------|
| ADM-080 | Notification created on status change | Student has application | 1. Admin changes status SUBMITTED → UNDER_REVIEW<br>2. Check notifications table | Notification created: type=APPLICATION_STATUS_CHANGED, userId=student, data={applicationId, oldStatus, newStatus} |
| ADM-081 | Notification for each status transition | Application goes through full workflow | 1. Track notifications at each step | Notification created at EACH transition |
| ADM-082 | Notification on bulk status change | Bulk action on 5 applications | 1. Execute bulk "Reject"<br>2. Check notifications | 5 notifications created (one per student) |
| ADM-083 | Notification content includes details | Status changed | 1. Check notification message | Message includes internship title, new status |
| ADM-084 | Student sees notification in UI | Student logged in | 1. Check notification bell/icon | Unread count increments, notification listed |

---

### 4.4 Cross-Cutting: Responsive Design Tests

| Test ID | Viewport | Page/Component | Key Checks |
|---------|----------|----------------|------------|
| RSP-001 | 320px | `/internships` | Single column cards, filters in drawer, touch-friendly tap targets |
| RSP-002 | 320px | `/internships/[id]` | Stacked sections, apply button full-width, readable text |
| RSP-003 | 320px | `/internships/[id]/apply` | Vertical stepper, stacked form fields, native file picker |
| RSP-004 | 320px | `/dashboard` (Applications tab) | Stacked cards, horizontal scroll for status badges if needed |
| RSP-005 | 320px | `/admin/internships` | Stacked table rows or card view, action menu |
| RSP-006 | 320px | `/admin/applications` | Horizontal scroll table, sticky student name column |
| RSP-007 | 768px | All above | 2-column grids where appropriate, sidebar filters |
| RSP-008 | 1024px | All above | 3-column grids, full table visibility |
| RSP-009 | 1440px | All above | Optimal spacing, 4-column grids where suitable |

---

### 4.5 Cross-Cutting: Accessibility Tests

| Test ID | Category | Component | Check |
|---------|----------|-----------|-------|
| A11Y-001 | Keyboard | All pages | Tab order logical, focus visible, no keyboard traps |
| A11Y-002 | Keyboard | Apply form | All steps navigable, Enter submits, Escape closes modals |
| A11Y-003 | Screen Reader | Status badges | Status announced with role="status" or aria-live |
| A11Y-004 | Screen Reader | File upload | Drop zone labeled, file selected announced |
| A11Y-005 | Screen Reader | Admin tables | Headers associated, sort announced |
| A11Y-006 | Color Contrast | All text | WCAG AA (4.5:1) for normal, 3:1 for large text |
| A11Y-007 | Color Contrast | Status badges | Text on background meets contrast |
| A11Y-008 | Focus Management | Modals | Focus trapped, returns to trigger on close |
| A11Y-009 | ARIA | Accordions/tabs | Proper roles, aria-expanded, aria-controls |
| A11Y-010 | Forms | All forms | Labels associated, required announced, errors linked via aria-describedby |

---

### 4.6 Cross-Cutting: Performance Baselines

| Test ID | Metric | Target | Measurement |
|---------|--------|--------|-------------|
| PERF-001 | LCP (Internship Listing) | < 2.5s | Lighthouse/Chrome DevTools |
| PERF-002 | LCP (Application Form) | < 2.5s | Lighthouse/Chrome DevTools |
| PERF-003 | LCP (Admin Review Queue) | < 3s | Lighthouse/Chrome DevTools |
| PERF-004 | API: List internships (20 items) | < 500ms | Network tab / custom timing |
| PERF-005 | API: Submit application | < 1s | Network tab |
| PERF-006 | API: Admin status update | < 300ms | Network tab |
| PERF-007 | Resume upload (5MB) | < 5s | Network tab |
| PERF-008 | CLS (All pages) | < 0.1 | Lighthouse |

---

## 5. Automated Test Coverage

### 5.1 Unit Tests (Vitest)

| File | Tests |
|------|-------|
| `src/lib/validation/internship.test.ts` | Internship create/update validation |
| `src/lib/validation/application.test.ts` | Application submission validation, resume validation, status transition rules |
| `src/lib/utils/status-transitions.test.ts` | Valid/invalid status transition matrix |

### 5.2 Integration Tests (Vitest + Test DB)

| File | Tests |
|------|-------|
| `src/app/api/internships/route.test.ts` | GET (list with filters), POST (admin create) |
| `src/app/api/internships/[id]/route.test.ts` | GET (detail), PATCH (admin update), DELETE |
| `src/app/api/internships/[id]/apply/route.test.ts` | POST (submit application), validation |
| `src/app/api/admin/applications/route.test.ts` | GET (list with filters), PATCH (bulk update) |
| `src/app/api/admin/applications/[id]/route.test.ts` | GET (detail), PATCH (status update) |

### 5.3 Component Tests (React Testing Library)

| File | Tests |
|------|-------|
| `src/app/internships/InternshipCard.test.tsx` | Rendering, filter interaction |
| `src/app/internships/[id]/ApplyForm.test.tsx` | Step navigation, validation, file upload |
| `src/app/dashboard/ApplicationsTab.test.tsx` | Status badges, withdraw action |
| `src/app/admin/applications/ReviewQueue.test.tsx` | Filters, bulk selection, status dropdown |

### 5.4 E2E Tests (Playwright)

| File | Critical Path |
|------|---------------|
| `tests/e2e/internship-discovery.spec.ts` | Browse → filter → detail → apply |
| `tests/e2e/application-submission.spec.ts` | Multi-step form → resume upload → confirm |
| `tests/e2e/application-tracking.spec.ts` | Dashboard → view status → withdraw |
| `tests/e2e/admin-review-workflow.spec.ts` | Queue → detail → status transitions → bulk |
| `tests/e2e/notifications.spec.ts` | Status change → notification created |

---

## 6. Defect Tracking Template

| Field | Description |
|-------|-------------|
| Defect ID | INT-XXXX (auto-assigned) |
| Title | One-line summary |
| Severity | Critical / High / Medium / Low |
| Component | Listing / Application / Admin Review / Cross-cutting |
| Steps to Reproduce | Numbered steps |
| Expected Result | What should happen |
| Actual Result | What actually happens |
| Evidence | Screenshot, video, log snippet |
| Environment | Local / Preview / Production |
| Status | Open / In Progress / Fixed / Verified / Won't Fix |
| Assigned To | Backend / Frontend / DevOps |
| Related Test Case | Test ID from this plan |

### Severity Definitions
- **Critical**: Data loss, security breach, complete feature failure, blocks release
- **High**: Major feature broken, workaround exists but poor UX
- **Medium**: Minor feature issue, cosmetic, partial functionality
- **Low**: Enhancement, minor polish, edge case

---

## 7. Test Execution Schedule

| Phase | Duration | Focus |
|-------|----------|-------|
| Test Plan Review | Day 1 | Stakeholder review of this plan |
| Test Environment Setup | Day 1-2 | Seed test data, configure environments |
| Automated Test Development | Day 2-5 | Write unit/integration/component/E2E tests |
| Manual Test Execution | Day 5-8 | Execute manual test cases from Section 4 |
| Defect Triage & Retest | Day 8-10 | Fix verification, regression testing |
| Accessibility Audit | Day 9 | Automated (axe) + manual keyboard/screen reader |
| Responsive Testing | Day 9 | Viewport testing across breakpoints |
| Performance Baseline | Day 10 | Lighthouse CI, API timing |
| Security Review Handoff | Day 10 | Provide test evidence to Security Reviewer |
| Sign-off | Day 11 | Final verdict, release recommendation |

---

## 8. Entry/Exit Criteria

### Entry Criteria (to start testing)
- [ ] Feature code merged to test branch
- [ ] Test environment deployed with seeded data
- [ ] Test accounts created (student1, student2, admin)
- [ ] Supabase Storage bucket `internship-resumes` configured
- [ ] Database migrations applied

### Exit Criteria (to sign off)
- [ ] All Critical Path tests (Section 4) PASS
- [ ] Zero Critical/High severity defects open
- [ ] Medium defects ≤ 5 with documented workarounds
- [ ] Accessibility: Zero critical a11y violations (axe-core)
- [ ] Responsive: All breakpoints verified (Section 4.4)
- [ ] Performance: All baselines met (Section 4.6)
- [ ] Automated test coverage ≥ 80% for new code
- [ ] Security Review completed and passed
- [ ] Test report delivered with evidence

---

## 9. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Features not implemented (placeholders only) | High | Blocks all testing | Early verification, escalate to Build Coordinator |
| Supabase Storage not configured | Medium | Resume upload fails | Verify bucket config in setup |
| Status transition logic bugs | Medium | Data integrity issues | Comprehensive unit tests for transition matrix |
| Notification race conditions | Low | Missed notifications | Idempotent notification creation, test bulk actions |
| File upload size/type bypass | Medium | Security/storage issues | Server-side validation + client-side |
| Admin bulk action performance | Low | Timeout on large batches | Batch processing, test with 100+ items |

---

## 10. Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| QA Engineer | | | |
| Build Coordinator | | | |
| Project Owner | | | |

---

*This test plan is a living document. Update as features evolve and defects are discovered.*