# ERVION Technologies — Development Governance

This document defines approval rules, security boundaries, code quality standards, testing requirements, and completion criteria for the ERVION platform.

---

## 1. Approval Rules

### Project Owner Approval Required

**No agent may proceed without explicit Project Owner approval for:**

| Category | Specific Actions |
|----------|------------------|
| **Production Deployment** | Any deployment to production environment (Vercel production, custom domain) |
| **Destructive Database Operations** | `DROP TABLE`, `TRUNCATE`, mass `UPDATE`/`DELETE` without `WHERE`, schema drops, migration rollbacks in production |
| **Data Deletion** | Deleting student records, course content, applications, certificates, any production data |
| **Secrets Exposure** | Publishing `.env` files, committing secrets to git, sharing API keys, database URLs, auth secrets |
| **Paid Services** | Upgrading Vercel/Supabase/GitHub plans, purchasing domains, enabling paid add-ons, activating billing |
| **External Communications** | Sending real emails to users, SMS, push notifications, webhooks to external services |
| **Financial Settings** | Payment processor configuration, pricing changes, subscription logic, refund processing |

### Build Coordinator Approval Required

**Build must approve (can deny) before specialists proceed:**

| Category | Specific Actions |
|----------|------------------|
| **Architecture Changes** | New modules, changed boundaries, new external dependencies, framework upgrades |
| **Security Policy Changes** | RLS policy modifications, auth flow changes, CORS updates, CSP changes |
| **Database Schema Changes** | New tables, column changes, index additions, migration creation |
| **API Contract Changes** | Breaking changes, new endpoints, response format changes, versioning |
| **Infrastructure Changes** | CI/CD pipeline modifications, new environments, monitoring changes |
| **Scope Changes** | Adding/removing features from current milestone |

### No Approval Needed (Standard Development)

- Local development and testing
- Documentation creation and updates
- Safe project file creation (source code, tests, configs)
- Preview deployments (Vercel PR deployments, Supabase preview branches)
- Running tests, linters, type-checkers
- Dependency updates within same major version (Dependabot PRs)
- Bug fixes within existing contracts
- Refactoring with no behavior change

---

## 2. Security Boundaries

### Mandatory Security Practices

| Area | Requirement |
|------|-------------|
| **Authentication** | All endpoints require auth except explicit public routes; Supabase Auth or equivalent; secure session handling |
| **Authorization** | Every endpoint checks permissions; resource-level authorization (users access own data only); admin functions gated |
| **Database** | Row Level Security (RLS) enabled on all tables; least-privilege roles; no direct DB access from frontend |
| **Input Validation** | All inputs validated server-side (Zod/Valibot); client-side validation for UX only |
| **Output Encoding** | XSS prevention via framework defaults (React auto-escapes); explicit encoding for dangerouslySetInnerHTML |
| **Secrets** | Zero secrets in code, config, logs; all via environment variables; GitHub Environments / Vercel Env / Supabase Vault |
| **Dependencies** | `npm audit` in CI; Dependabot/Renovate enabled; lockfile integrity verified |
| **Headers** | CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy configured |
| **Cookies** | Secure, HttpOnly, SameSite=Lax (or Strict) for auth cookies |
| **Error Handling** | No stack traces or internals in production responses; generic user messages |

### Security Review Triggers

**Automatic Security Reviewer invocation required for:**
- Any auth/authorization code changes
- Database RLS policy changes
- New API endpoints or modified validation
- File upload handling
- Configuration changes (headers, CORS, CSP)
- New third-party integrations
- Secrets management changes

---

## 3. Code Quality Standards

### TypeScript
- **Strict mode**: Enabled (`"strict": true` in tsconfig)
- **No `any`**: Explicit types required; `unknown` preferred over `any`
- **Unused variables**: Error on unused (`"noUnusedLocals": true`, `"noUnusedParameters": true`)
- **Exact optional properties**: `"exactOptionalPropertyTypes": true`

### Linting & Formatting
- **ESLint**: Recommended + TypeScript + React + Prettier plugins
- **Prettier**: Single quotes, trailing commas, 100 char line width
- **CI Gate**: `npm run lint` and `npm run format:check` must pass

### React/Next.js
- **Server Components by default**: Use `'use client'` only when necessary
- **Component composition**: Prefer composition over inheritance
- **Props typing**: Explicit interfaces for all component props
- **Hook rules**: ESLint plugin for React hooks enabled

### Database
- **Migrations**: Version-controlled, sequential, reversible
- **Naming**: snake_case for tables/columns; descriptive names
- **Indexes**: Created for all foreign keys and common query patterns
- **Constraints**: NOT NULL, CHECK, UNIQUE at database level
- **RLS**: Policy per table per role; test cases documented

### API Design
- **RESTful** or **tRPC** per Architect decision
- **Validation**: Request body + query params validated
- **Errors**: Consistent format `{ error: { code, message, details? } }`
- **Status codes**: 200, 201, 400, 401, 403, 404, 409, 422, 500
- **Pagination**: Cursor-based for lists; max page size enforced

---

## 4. Testing Requirements

### Coverage Minimums (Enforced in CI)

| Test Type | Minimum Coverage | Scope |
|-----------|------------------|-------|
| Unit Tests | 80% | Business logic, utilities, validation, pure functions |
| Integration Tests | 70% | API endpoints, database operations, auth flows |
| Component Tests | 60% | Reusable UI components, forms, data display |
| E2E Tests | 100% of critical paths | Student enrollment, admin workflows, auth flows |

### Test Categories

**Unit Tests** (Vitest)
- Pure functions, validation schemas, utility functions
- No external dependencies (mocked)
- Fast, deterministic, parallel

**Integration Tests** (Vitest + Test DB)
- API route handlers
- Database queries and mutations
- Authentication flows
- Real database (Supabase local or test instance)

**Component Tests** (React Testing Library)
- Rendering with various props
- User interactions (click, input, submit)
- Accessibility (axe-core integration)
- Error and loading states

**E2E Tests** (Playwright)
- Critical user journeys (full stack)
- Cross-browser (Chromium, Firefox, WebKit)
- Mobile viewports
- Visual regression (optional)

### Test Data
- **Synthetic only**: Factory-generated (no production data)
- **Isolated**: Each test creates own data; cleaned up after
- **Realistic**: Matches production constraints and edge cases

### CI Pipeline
```yaml
# Required checks (all must pass)
- TypeScript compile (tsc --noEmit)
- ESLint
- Prettier
- Unit tests
- Integration tests
- Component tests
- Build (next build)
```

---

## 5. Completion Criteria

### Task-Level (Per `docs/tasks.md` Entry)

A task is **Verified Complete** only when:

- [ ] Implementation matches acceptance criteria exactly
- [ ] All automated tests pass (unit, integration, component)
- [ ] Code passes lint, type-check, format checks
- [ ] QA Engineer independently verified (Pass verdict)
- [ ] Security Reviewer approved (if security-relevant)
- [ ] Build Coordinator verified integration
- [ ] Documentation updated (ADR, PRD, README as applicable)
- [ ] Task register updated with evidence links

### Feature-Level (Group of Tasks)

A feature is **Release Ready** only when:

- [ ] All constituent tasks Verified Complete
- [ ] E2E tests pass for full user journey
- [ ] Performance baseline met (Core Web Vitals, API latency)
- [ ] Accessibility audit passes (automated + manual spot check)
- [ ] Security review complete with no Critical/High findings
- [ ] Preview deployment tested by Build
- [ ] Runbooks updated for operational procedures

### Release-Level (Initial Launch)

Initial release **Approved for Production** only when:

- [ ] All planned features Release Ready
- [ ] Project Owner approves scope and quality
- [ ] Production deployment runbook tested
- [ ] Backup/restore verified
- [ ] Monitoring/alerting configured
- [ ] Rollback procedure documented and tested
- [ ] Cost analysis confirms free-tier sustainability

---

## 6. Git & Version Control

### Branching Strategy
- `main` — Production-ready, protected
- `develop` — Integration branch (optional, per team preference)
- `feature/TASK-XXX-description` — Feature branches
- `fix/TASK-XXX-description` — Bug fixes
- `chore/description` — Maintenance

### Commit Standards
- **Conventional Commits**: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`
- **Scope**: `feat(api):`, `feat(ui):`, `fix(auth):`
- **References**: `Closes TASK-XXX` in footer

### Pull Requests
- **Required**: All changes via PR (no direct pushes to main)
- **Required reviews**: Build + at least one specialist (or QA/Security)
- **Required checks**: All CI gates pass
- **Squash merge**: Clean history

---

## 7. Documentation Standards

### Required Documents (Always Current)
| Document | Location | Updated By |
|----------|----------|------------|
| Project Charter | `docs/project-charter.md` | Build |
| Agent Responsibilities | `docs/agent-responsibilities.md` | Build |
| Agent Workflow | `docs/agent-workflow.md` | Build |
| Development Governance | `docs/development-governance.md` | Build |
| Roadmap | `docs/roadmap.md` | Build + Product Analyst |
| Task Register | `docs/tasks.md` | Build |
| PRD | `docs/prd.md` | Product Analyst |
| Architecture Decisions | `docs/architecture/decisions/` | Architect |
| Database Schema | `docs/database/schema.md` | Database Engineer |
| Security Findings | `docs/security/findings/` | Security Reviewer |
| Runbooks | `docs/runbooks/` | DevOps Engineer |

### ADR Format
```markdown
# ADR-XXX: [Title]

## Status
Proposed | Accepted | Superseded

## Context
[Problem, constraints, assumptions]

## Decision
[What we decided]

## Consequences
### Positive
- ...
### Negative
- ...
### Risks
- ...
```

---

## 8. Free-Tier Discipline

### Monitoring Requirements
- **Weekly**: Check Vercel bandwidth, build minutes, function invocations
- **Weekly**: Check Supabase DB size, bandwidth, auth MAU, storage
- **Monthly**: Update `docs/infrastructure/cost-analysis.md` with projections

### Upgrade Triggers (Documented in Advance)
| Service | Free Limit | 80% Warning | Upgrade Plan |
|---------|------------|-------------|--------------|
| Vercel Bandwidth | 100 GB/mo | 80 GB | Pro ($20/mo) |
| Vercel Build Mins | 6,000/mo | 4,800 | Pro |
| Supabase DB | 500 MB | 400 MB | Pro ($25/mo) |
| Supabase Bandwidth | 2 GB/mo | 1.6 GB | Pro |
| Supabase Storage | 50 MB | 40 MB | Pro |
| GitHub Actions | 2,000 min/mo | 1,600 | Paid plans |

### Cost Approval
- Any projected upgrade → Build documents → Project Owner approves
- No surprise costs

---

## 9. Incident Response

### Severity Levels
| Level | Definition | Response |
|-------|------------|----------|
| **SEV-1** | Production down, data loss, security breach | Immediate: Build + Project Owner + all hands |
| **SEV-2** | Major feature broken, performance degraded | Within 1 hour: Build + relevant specialist |
| **SEV-3** | Minor bug, non-critical feature | Next business day: Assigned specialist |

### Runbooks Required
- `docs/runbooks/deployment.md`
- `docs/runbooks/rollback.md`
- `docs/runbooks/database-restore.md`
- `docs/runbooks/security-incident.md`
- `docs/runbooks/outage-communication.md`

---

## 10. Compliance & Audit

### Traceability
Every production change must be traceable:
- Task ID → PR → Commit → Deploy → Verification

### Audit Log
- Git history (immutable)
- GitHub Actions logs (90 days)
- Vercel deployment logs
- Supabase audit logs (if enabled)

### Review Cadence
- **Weekly**: Build reviews task register, blockers, progress
- **Bi-weekly**: Architecture review (Architect + Build)
- **Monthly**: Security posture review (Security Reviewer + Build)
- **Quarterly**: Cost and infrastructure review (DevOps + Build + Project Owner)

---

*Governance is not bureaucracy — it's the guardrails that let us move fast safely. Build enforces; agents comply.*