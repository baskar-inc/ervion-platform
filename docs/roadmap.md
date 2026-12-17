# ERVION Technologies — Platform Roadmap

High-level phases for the ERVION platform. **Implementation has not started.** This roadmap guides prioritization and will be refined by Build with specialist input.

---

## Phase 0: Foundation (Weeks 1-2) — *Current Setup Complete*

**Objective**: AI engineering environment ready for coordinated development

- [x] Agent definitions created (Product Analyst, Architect, Database, Backend, Frontend, QA, Security, DevOps)
- [x] Project configuration (`opencode.jsonc`, `AGENTS.md`)
- [x] Governance documents (Charter, Responsibilities, Workflow, Model Matrix, Governance)
- [x] Task register initialized
- [ ] Model verification testing (each agent with assigned model)
- [ ] CI/CD foundation (GitHub Actions workflow skeleton)

**Exit Criteria**: Fresh OpenCode session can invoke Build → Build delegates to specialists → Specialists execute test tasks

---

## Phase 1: Core Architecture & Database (Weeks 3-5)

**Objective**: Solid technical foundation with verified decisions

### 1.1 Architecture Decisions (Architect + Build)
- [ ] ADR: Application architecture (Next.js App Router, modular monolith)
- [ ] ADR: API layer (tRPC vs Server Actions vs REST)
- [ ] ADR: State management (React Query + Server Components)
- [ ] ADR: Authentication (Supabase Auth integration pattern)
- [ ] ADR: Database ORM (Prisma vs Drizzle vs raw SQL)
- [ ] ADR: Styling (Tailwind CSS vs CSS Modules)
- [ ] ADR: Video embed strategy (iframe sandboxing, providers)

### 1.2 Database Design (Database Engineer + Architect)
- [ ] ER diagram for all core entities
- [ ] Schema documentation (`docs/database/schema.md`)
- [ ] Migration tooling setup (Prisma Migrate / Supabase CLI)
- [ ] RLS policy design for all tables
- [ ] Index strategy for query patterns
- [ ] Initial migration files created (not applied)

### 1.3 Infrastructure Foundation (DevOps + Architect)
- [ ] Vercel project linked (preview deployments working)
- [ ] Supabase project configured (local dev + cloud)
- [ ] GitHub Actions CI pipeline (type-check, lint, test, build)
- [ ] Environment variable management (`.env.example`, GitHub Environments)
- [ ] Preview deployment auto on PR
- [ ] Basic monitoring (Sentry, Vercel Analytics)

**Exit Criteria**: All ADRs accepted, schema documented, CI passing, preview deployments working

---

## Phase 2: Authentication & Core Backend (Weeks 6-8)

**Objective**: Secure auth and foundational APIs operational

### 2.1 Authentication (Backend Engineer + Security Reviewer)
- [ ] Supabase Auth integration (email/password, OAuth providers)
- [ ] Session management (server-side validation, middleware)
- [ ] Protected route patterns (middleware, layout.tsx)
- [ ] Password reset flow (secure tokens, rate limiting)
- [ ] Role-based access (student, admin) with RLS cooperation
- [ ] Auth API contracts documented

### 2.2 Core Backend Services (Backend Engineer + Database Engineer)
- [ ] User profile API (CRUD, validation)
- [ ] Course/Category API (admin CRUD, student read)
- [ ] Enrollment API (enroll, progress, completion)
- [ ] Database seed data for development
- [ ] API error handling standard
- [ ] Request/response logging (sanitized)

### 2.3 Security Review (Security Reviewer)
- [ ] Auth implementation review
- [ ] RLS policy verification
- [ ] API security baseline
- [ ] Secrets management audit

**Exit Criteria**: Auth working end-to-end, core APIs tested, security review passed

---

## Phase 3: Student Course Experience (Weeks 9-13)

**Objective**: Students can discover, enroll, learn, and earn certificates

### 3.1 Course Discovery & Enrollment (Frontend + Backend)
- [ ] Course catalog page (filtering, search, categories)
- [ ] Course detail page (curriculum, instructor, reviews placeholder)
- [ ] Enrollment flow (one-click, confirmation)
- [ ] Student dashboard (enrolled courses, progress overview)

### 3.2 Course Player (Frontend + Backend)
- [ ] Course sidebar navigation (sections, lessons)
- [ ] Lesson content rendering (video embed, text, markdown)
- [ ] Progress tracking (lesson complete, section complete, course complete)
- [ ] Resume where left off
- [ ] Video embed player (YouTube/Vimeo iframe, sandboxed)

### 3.3 Assessments (Backend + Frontend + Database)
- [ ] Assessment types (quiz, assignment, project)
- [ ] Question bank (multiple choice, text, code)
- [ ] Assessment taking interface (timed, auto-save)
- [ ] Submission and grading (auto-grade for quiz, manual for others)
- [ ] Results view (score, feedback, pass/fail)

### 3.4 Certificates (Backend + Frontend + Database)
- [ ] Eligibility rules (course completion + assessment pass)
- [ ] Certificate generation (PDF or HTML, unique ID)
- [ ] Certificate verification page (public, by ID)
- [ ] Student certificate library
- [ ] Admin certificate management

### 3.4 QA & Security (QA + Security Reviewer)
- [ ] Test plans for all student flows
- [ ] Automated test coverage (unit, integration, E2E)
- [ ] Security review of student data handling
- [ ] Accessibility audit (WCAG 2.1 AA)

**Exit Criteria**: Full student course journey verified, tested, secure

---

## Phase 4: Internship Marketplace (Weeks 14-17)

**Objective**: Students can discover and apply to internships

### 4.1 Internship Listings (Backend + Frontend + Database)
- [ ] Internship CRUD (admin)
- [ ] Internship listing page (filters: location, type, skills, duration)
- [ ] Internship detail page (description, requirements, company info)
- [ ] Search and filtering

### 4.2 Application Workflow (Backend + Frontend + Database)
- [ ] Application form (profile auto-fill, custom questions, resume upload)
- [ ] Application submission (confirmation, tracking ID)
- [ ] Student application dashboard (status, timeline)
- [ ] Withdraw application option

### 4.3 Admin Review (Backend + Frontend)
- [ ] Application review queue (filter by internship, status)
- [ ] Application detail view (student profile, answers, resume)
- [ ] Status updates (reviewed, shortlisted, interview, offered, rejected)
- [ ] Bulk actions
- [ ] Notification triggers (email template preparation)

### 4.4 QA & Security (QA + Security Reviewer)
- [ ] Test plans for internship flows
- [ ] File upload security (resume validation, storage)
- [ ] PII handling review (student data in applications)

**Exit Criteria**: Internship discovery → application → review → status tracking verified

---

## Phase 5: Admin Dashboard & Platform Management (Weeks 18-21)

**Objective**: Complete admin control over platform content and users

### 5.1 Admin Dashboard (Frontend + Backend)
- [ ] Overview metrics (students, enrollments, completions, applications)
- [ ] Quick actions (create course, publish internship, review apps)
- [ ] Navigation and layout

### 5.2 Student Management (Backend + Frontend)
- [ ] Student list (search, filter, pagination)
- [ ] Student detail (profile, enrollments, progress, certificates, applications)
- [ ] Admin actions (impersonate, suspend, edit profile, reset password)
- [ ] Export student data (CSV)

### 5.3 Content Management (Backend + Frontend)
- [ ] Course builder (sections, lessons, drag-drop reorder)
- [ ] Rich text editor for lesson content
- [ ] Video embed management (URL validation, preview)
- [ ] Assessment builder (questions, options, correct answers)
- [ ] Category management
- [ ] Publish/unpublish workflow

### 5.4 Enrollment & Assessment Management (Backend + Frontend)
- [ ] Enrollment overview (all students, all courses)
- [ ] Manual enrollment/unenrollment
- [ ] Assessment results review
- [ ] Grade adjustments
- [ ] Certificate override (issue/revoke)

### 5.5 Internship Management (Backend + Frontend)
- [ ] Internship CRUD with full details
- [ ] Application review workflow
- [ ] Status management with notifications
- [ ] Reporting (applications by internship, conversion rates)

### 5.6 Platform Settings & Reports (Backend + Frontend)
- [ ] Site settings (name, branding, contact, legal)
- [ ] Email templates (welcome, enrollment, certificate, application updates)
- [ ] Reports (enrollment trends, completion rates, popular courses)
- [ ] Audit log viewer

### 5.7 QA & Security (QA + Security Reviewer)
- [ ] Admin privilege testing (no student access to admin)
- [ ] Impersonation security
- [ ] Data export privacy
- [ ] Full admin workflow test coverage

**Exit Criteria**: Admin can fully manage platform without code changes

---

## Phase 6: Notifications & Polish (Weeks 22-24)

**Objective**: Production-ready polish and communication

### 6.1 Notification System (Backend + Frontend + Database)
- [ ] In-app notification center (bell icon, list, mark read)
- [ ] Notification types (enrollment, progress, certificate, application status, system)
- [ ] Email notification templates (SendGrid/Resend integration prep)
- [ ] Notification preferences (per user, per type)
- [ ] Real-time indicator (polling or SSE - optional)

### 6.2 Polish & Quality (All Engineers)
- [ ] Loading states, empty states, error states everywhere
- [ ] Mobile responsiveness audit
- [ ] Cross-browser testing
- [ ] Performance optimization (bundle analysis, lazy loading)
- [ ] Accessibility final audit
- [ ] Design system consistency review
- [ ] Copy editing and UX writing

### 6.3 Operational Readiness (DevOps + Build)
- [ ] Production deployment runbook tested
- [ ] Rollback procedure tested
- [ ] Backup/restore verified
- [ ] Monitoring alerts configured
- [ ] Cost analysis finalized
- [ ] Documentation complete (README, runbooks, API docs)

**Exit Criteria**: Platform indistinguishable from production quality

---

## Phase 7: Launch Preparation (Weeks 25-26)

**Objective**: Controlled launch with Project Owner approval

### 7.1 Pre-Launch Checklist
- [ ] All Phase 1-6 exit criteria met
- [ ] Security review: Zero Critical/High findings
- [ ] QA sign-off: All critical paths verified
- [ ] Performance baselines documented
- [ ] Project Owner approves launch scope
- [ ] Launch plan documented (date, communication, rollback)

### 7.2 Production Deployment
- [ ] Production environment configured (custom domain, SSL)
- [ ] Production database migration executed
- [ ] Production deployment (Build + DevOps + Project Owner)
- [ ] Smoke tests in production
- [ ] Monitoring verified

### 7.3 Post-Launch (Week 1)
- [ ] Daily health checks
- [ ] User feedback collection
- [ ] Bug triage and hotfix process
- [ ] Performance monitoring

**Exit Criteria**: ERVION live and operating within free-tier limits

---

## Post-Launch Roadmap (Future Phases)

### Phase 8: Employer Portal (If Justified)
- Employer self-service internship posting
- Employer dashboard for application review
- Company profiles

### Phase 9: Instructor Features (If Justified)
- Instructor course management
- Revenue sharing (if payments added)
- Instructor analytics

### Phase 10: Payments & Monetization (If Required)
- Stripe/Paddle integration
- Course pricing, coupons, subscriptions
- Certificate verification as paid service
- Financial reporting

### Phase 11: Advanced Features
- Learning paths / curricula
- Discussion forums / Q&A
- Live sessions / webinars
- AI-powered recommendations
- Multi-language support
- Mobile app (React Native / Capacitor)

### Phase 12: Scale & Enterprise
- Multi-tenancy (organizations/schools)
- SSO / SAML / OIDC
- Advanced analytics / BI
- White-labeling
- SLA-backed hosting

---

## Milestone Summary

| Milestone | Target | Key Deliverable |
|-----------|--------|-----------------|
| M0: Foundation | Week 2 | AI team ready, CI/CD skeleton |
| M1: Architecture & DB | Week 5 | ADRs, schema, infra foundation |
| M2: Auth & Core Backend | Week 8 | Secure auth, core APIs |
| M3: Student Courses | Week 13 | Full learning experience |
| M4: Internships | Week 17 | Marketplace + applications |
| M5: Admin Dashboard | Week 21 | Complete platform control |
| M6: Notifications & Polish | Week 24 | Production quality |
| M7: Launch | Week 26 | ERVION live |

---

## Resource Assumptions

- **Team**: 1 Build Coordinator + 7 Specialist Agents (AI)
- **Human**: 1 Project Owner (approvals, decisions)
- **Infrastructure**: Free-tier Vercel + Supabase + GitHub Actions
- **No external contractors or paid services in initial release**

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Free tier limits hit early | Medium | High | Monitor weekly; design for efficiency; document upgrade triggers |
| Model capability gaps | Medium | Medium | Verify each model-agent pairing in Phase 0; have fallback models |
| Scope creep | High | Medium | Strict change control; Product Analyst gates; Build enforces |
| Security findings delay launch | Low | High | Security Reviewer engaged early; secure by default |
| Integration complexity | Medium | High | Modular monolith; clear contracts; incremental integration |
| Single Project Owner bottleneck | Medium | Medium | Clear approval criteria; async decisions where possible |

---

*Roadmap is a living document. Build updates with specialist input and Project Owner approval.*