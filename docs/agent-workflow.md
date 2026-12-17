# ERVION Technologies — Agent Workflow

This document defines how the Build coordinator delegates work, collects results, integrates changes, and requests reviews.

---

## 1. Core Workflow

```
Project Owner → Build → Specialist Agents → Integration → QA → Security → Build Verification → Project Owner
```

### Phase 1: Task Definition (Build)
1. Project Owner provides objective or Build identifies next task from register
2. Build creates/updates task in `docs/tasks.md` with:
   - Clear title and description
   - Acceptance criteria (testable, specific)
   - Assigned specialist(s)
   - Dependencies (other tasks, external)
   - File ownership assignments (prevent conflicts)
   - Priority and target milestone

### Phase 2: Delegation (Build → Specialists)
1. Build invokes specialist subagent(s) with:
   - Task reference (ID from register)
   - Full context: relevant files, prior decisions, contracts
   - Acceptance criteria
   - File ownership boundaries
   - Any constraints or requirements
2. Specialist acknowledges and begins work

### Phase 3: Execution (Specialist)
1. Specialist inspects existing work in assigned files
2. Specialist implements changes per requirements
3. Specialist runs relevant tests (unit, integration, lint)
4. Specialist prepares completion report with:
   - Files created/modified/deleted
   - Decisions made and rationale
   - Tests executed and actual results
   - Unresolved issues or blockers
   - Evidence (logs, screenshots, test output)

### Phase 4: Integration (Build)
1. Build reviews specialist reports
2. Build integrates changes (merge, resolve conflicts if any)
3. Build runs full test suite (lint, type-check, unit, integration)
4. Build updates task register with integration status

### Phase 5: QA Review (Build → QA)
1. Build delegates QA verification with:
   - Task reference and acceptance criteria
   - Access to preview deployment or local environment
   - Specific test scenarios to verify
2. QA Engineer executes test plan
3. QA reports: Pass/Fail/Blocked with evidence
4. If Fail: Build routes back to specialist with defect details

### Phase 6: Security Review (Build → Security)
**Required for**: Auth, authorization, database access, API changes, config changes, secret handling
1. Build delegates security review with:
   - Changed files and diffs
   - Threat model context
   - Specific concerns
2. Security Reviewer inspects and reports findings
3. Findings tracked in `docs/security/findings/`
4. Critical/High: Immediate escalation to Build + Project Owner
5. Medium/Low: Routed to specialist for remediation

### Phase 7: Build Verification (Build)
1. Build verifies all reviews passed
2. Build confirms task acceptance criteria met
3. Build updates task register: **Verified Complete**
4. Build updates documentation (ADRs, PRD, README as needed)

### Phase 8: Project Owner Report (Build → Project Owner)
1. Build summarizes completed work
2. Reports any blockers, decisions, or scope changes
3. Requests approval for any production-impacting changes

---

## 2. Delegation Patterns

### Single Specialist
```
Build → [Specialist] → Build
```
Used for: Focused tasks within one domain (e.g., "Create course enrollment API")

### Sequential Specialists
```
Build → [Specialist A] → Build → [Specialist B] → Build
```
Used for: Dependencies (e.g., Database Engineer creates schema → Backend Engineer implements API)

### Parallel Specialists
```
Build → [Specialist A] + [Specialist B] (simultaneous) → Build
```
Used for: Independent work (e.g., Frontend builds UI components + Backend builds API)
**Rule**: Build assigns non-overlapping file ownership before delegating

### Review Chain
```
Build → [Specialist] → Build → [QA] → Build → [Security] → Build
```
Standard for all feature work

---

## 3. Task Register Management (`docs/tasks.md`)

### Task Fields
| Field | Description |
|-------|-------------|
| ID | Unique identifier (TASK-001, TASK-002) |
| Title | Brief descriptive title |
| Description | Detailed scope |
| Acceptance Criteria | Bullet list of testable conditions |
| Owner | Assigned specialist(s) |
| Status | `Pending` \| `In Progress` \| `In Review` \| `QA` \| `Security` \| `Verified` \| `Blocked` |
| Dependencies | Task IDs that must complete first |
| Files | Owned files (prevent conflicts) |
| Created | Date |
| Updated | Date |
| Verified By | Build session reference |
| Evidence | Links to test results, review reports |

### Status Transitions
```
Pending → In Progress → In Review → QA → Security → Verified
                    ↓           ↓        ↓
                  Blocked    Blocked  Blocked
```
- Build owns status transitions
- Specialists report completion; Build moves to `In Review`
- QA/Security move to `Verified` or back to `In Progress` with defects

---

## 4. Context Passing Protocol

When Build delegates to a specialist, the delegation message MUST include:

```
## Task: TASK-XXX - [Title]

### Acceptance Criteria
- [ ] Criterion 1
- [ ] Criterion 2

### Context Files
- `path/to/relevant/file1.ts` - Description
- `path/to/relevant/file2.md` - Description

### Prior Decisions / Contracts
- ADR-003: API uses tRPC
- Database schema: `docs/database/schema.md` (tables: users, courses)

### File Ownership
- You own: `src/app/api/courses/`, `src/lib/courses/`
- Do NOT edit: `src/app/api/auth/`, `database/migrations/`

### Constraints
- Follow existing patterns in `src/lib/api/`
- Use Zod for validation
- No direct database access from frontend

### Deliverables
- Implementation files
- Unit tests
- Updated API documentation
- Completion report with evidence
```

---

## 5. Specialist Report Template

Specialists MUST include in completion report:

```
## Completion Report: TASK-XXX

### Files Changed
- Created: `src/app/api/courses/route.ts`
- Modified: `src/lib/courses/service.ts`
- Deleted: (none)

### Decisions
- Used tRPC router pattern per ADR-003
- Added pagination with cursor-based approach

### Tests Executed
- Unit: `npm test src/lib/courses/` — 12 passed
- Integration: `npm test:integration api/courses` — 8 passed
- Lint: `npm run lint` — clean
- Type-check: `npm run typecheck` — clean

### Evidence
- Test output: [paste or reference]
- Lint output: clean

### Unresolved Issues
- None

### Blockers
- None
```

---

## 6. QA Review Protocol

### QA Delegation Includes:
- Task ID and acceptance criteria
- Preview deployment URL or local setup instructions
- Specific test scenarios beyond acceptance criteria
- Browser/device matrix for responsive testing

### QA Report:
```
## QA Report: TASK-XXX

### Test Environment
- Preview URL: https://ervion-preview-xxx.vercel.app
- Local: Verified

### Test Results
| Scenario | Expected | Actual | Pass/Fail |
|----------|----------|--------|-----------|
| Student enrolls in course | Enrollment created, progress 0% | Enrollment created, progress 0% | Pass |
| Student accesses unenrolled course | 403 Forbidden | 403 Forbidden | Pass |

### Defects Found
- DEF-001: [Description, severity, steps, evidence]

### Verdict
- [ ] Pass — All criteria met
- [ ] Fail — Defects block acceptance
- [ ] Blocked — Cannot test (specify reason)
```

---

## 7. Security Review Protocol

### Security Delegation Includes:
- Changed files with diffs
- Threat model for the feature
- Specific concern areas (auth, data exposure, etc.)

### Security Report:
```
## Security Review: TASK-XXX

### Scope Reviewed
- Files: `src/app/api/auth/`, `src/lib/auth/`
- Changes: New password reset flow

### Findings
| ID | Severity | File | Description | Recommendation |
|----|----------|------|-------------|----------------|
| SEC-001 | Medium | `src/lib/auth/reset.ts` | Token in URL | Move to header/body |

### Verdict
- [ ] Approved — No Critical/High findings
- [ ] Conditional — Medium/Low findings require remediation
- [ ] Rejected — Critical/High findings block release
```

---

## 8. Parallel Work Coordination

### Build Responsibilities:
1. **Analyze dependencies** before delegating
2. **Assign file ownership** explicitly — no overlap
3. **Sequence correctly**: Database → Backend → Frontend for full features
4. **Monitor progress** — specialists report status at checkpoints
5. **Resolve conflicts** — if overlap discovered, reassign immediately

### Example: Course Feature
```
Phase 1 (Parallel):
  - Database Engineer: Schema for courses, sections, lessons
  - DevOps: CI pipeline for migration testing

Phase 2 (Sequential):
  - Backend Engineer: Course API (depends on schema)
  
Phase 3 (Parallel):
  - Frontend Engineer: Course catalog UI (depends on API contract)
  - QA Engineer: Test plan for course enrollment (depends on acceptance criteria)

Phase 4 (Sequential):
  - Security Reviewer: API auth review (depends on Backend)
  - QA Engineer: Execute tests (depends on Frontend + Backend integrated)
```

---

## 9. Escalation Paths

| Situation | Escalation |
|-----------|------------|
| Specialist fails repeatedly | Build reassigns or completes via alternative route |
| Technical disagreement | Build collects evidence, decides, documents in ADR |
| Unresolved disagreement | Build escalates to Project Owner with summary |
| Critical security finding | Build → Project Owner immediately |
| Scope creep detected | Build → Product Analyst → Project Owner |
| Infrastructure blocker | Build → DevOps → Project Owner if cost impact |

---

## 10. Documentation Updates Per Task

Build ensures these are updated when task completes:
- `docs/tasks.md` — Task status, evidence links
- `docs/architecture/decisions/ADR-XXX.md` — If architectural decision made
- `docs/prd.md` — If requirements clarified/changed
- `README.md` — If setup or overview changes
- `docs/qa/test-plans/` — If new test scenarios
- `docs/security/findings/` — If security findings

---

*This workflow is mandatory. Build enforces compliance at every phase.*