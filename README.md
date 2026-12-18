# ERVION Technologies Platform

> **Student-focused online learning and internship platform** — Built with coordinated AI engineering.

## 🎯 Project Overview

**ERVION** is a production-oriented platform connecting students with online courses and internship opportunities, managed by a central administrator.

| Aspect | Details |
|--------|---------|
| **Organization** | ERVION Technologies |
| **Platform** | ERVION |
| **Target Audience** | Students |
| **Core Functions** | Online courses, internship marketplace |
| **Administration** | Central admin (content, users, applications) |
| **Infrastructure Strategy** | Free-first (Vercel + Supabase + GitHub Actions) |
| **Development Environment** | Windows + OpenCode v2.5.1 |

---

## 🏗️ AI Engineering Team

This project uses **OpenCode's built-in Build agent** as the central coordinator, with 8 specialist subagents:

| Agent | Role | Mode |
|-------|------|------|
| **Build** (built-in) | Principal Coordinator | Primary |
| `product-analyst` | Requirements, user stories, acceptance criteria | Subagent |
| `architect` | Architecture, tech evaluation, ADRs | Subagent |
| `database` | Schema, migrations, RLS, performance | Subagent |
| `backend` | APIs, business logic, auth, workflows | Subagent |
| `frontend` | UI, components, design system, integration | Subagent |
| `qa` | Test plans, automated tests, defect reporting | Subagent |
| `security-reviewer` | Security inspection (read-only) | Subagent |
| `devops` | CI/CD, infrastructure, monitoring, runbooks | Subagent |

**Coordination Flow**: Project Owner → Build → Specialists → Integration → QA → Security → Build Verification → Project Owner

---

## 📁 Project Structure

```
platform/
├── .opencode/
│   ├── agents/           # Specialist agent definitions
│   │   ├── product-analyst.md
│   │   ├── architect.md
│   │   ├── database.md
│   │   ├── backend.md
│   │   ├── frontend.md
│   │   ├── qa.md
│   │   ├── security-reviewer.md
│   │   └── devops.md
├── docs/
│   ├── project-charter.md           # Identity, objectives, scope, principles
│   ├── agent-responsibilities.md    # All roles, boundaries, collaboration
│   ├── agent-model-matrix.md        # Model recommendations (UNVERIFIED)
│   ├── agent-workflow.md            # Delegation, integration, review process
│   ├── development-governance.md    # Approval rules, quality, security, completion
│   ├── roadmap.md                   # 7-phase roadmap (26 weeks)
│   ├── tasks.md                     # Task register with status tracking
│   ├── architecture/decisions/      # ADRs (to be created)
│   ├── database/                    # Schema docs (to be created)
│   ├── qa/test-plans/               # Test plans (to be created)
│   ├── security/findings/           # Security findings (to be created)
│   ├── runbooks/                    # Operational procedures (to be created)
│   └── infrastructure/              # Cost analysis, env configs (to be created)
├── opencode.jsonc         # Project configuration (agents, permissions)
├── AGENTS.md              # Agent operating instructions
└── README.md              # This file
```

---

## 🚀 Getting Started

### Prerequisites (Verified Available)
- **OpenCode v2.5.1** — `C:\Users\baska\AppData\Roaming\ai.opencode.desktop\cli\2.5.1-x64\opencode-cli.exe`
- **Git 2.56.1** — Version control
- **Node.js 24.20.0** / **npm 12.0.2** — JavaScript runtime
- **Python 3.12.10** — Available for tooling
- **Ollama** — Local models (`qwen2.5-coder:7b`, `qwen3:4b`, `qwen3-vl:2b`)
- **Supabase CLI** — To be installed for database operations

### Not Yet Installed (Documented for Phase 1)
- **PostgreSQL / psql** — Will use Supabase local or cloud
- **Docker** — Optional for local Supabase

### Start a New Session
```bash
# From project root (E:\OpenCode\Platform)
opencode
# Or with specific session
opencode --session ses_xxxxxxxxxxxx
```

### First Session After Setup
1. OpenCode loads `opencode.jsonc` and `.opencode/agents/`
2. **Build agent** is the default coordinator
3. Provide Build with a comprehensive instruction, e.g.:
   > "Begin Phase 1: Create Architecture Decision Records for the 7 key decisions, then design the database schema. Delegate to Architect and Database Engineer."
4. Build will delegate, coordinate, and report progress

---

## 📋 Current Status

**Phase**: 0 — Foundation Setup **COMPLETE**
- ✅ Agent definitions created (8 specialists)
- ✅ Project configuration (`opencode.jsonc`, `AGENTS.md`)
- ✅ Governance documentation (8 docs in `docs/`)
- ✅ Task register initialized (82+ tasks across 7 phases)
- ⏳ **Next**: Model capability verification (TASK-005)
- ⏳ **Next**: CI/CD skeleton (TASK-006)

**Implementation Status**: **NOT STARTED** — No application code, database, or infrastructure created yet.

---

## 🔑 Key Principles

1. **Build Coordinates** — Single point of delegation and verification
2. **Specialists Stay in Lane** — No feature implementation by Product Analyst/Architect; no code changes by QA/Security
3. **Evidence-Based** — Every completion requires test output, logs, screenshots
4. **Security by Default** — RLS, validation, least privilege, read-only Security Reviewer
5. **Free-Tier Discipline** — Monitor usage; document upgrade triggers; no surprise costs
6. **Honest Reporting** — UNVERIFIED labeled until tested; blockers escalated immediately

---

## 📚 Documentation Index

| Document | Purpose |
|----------|---------|
| `docs/project-charter.md` | Project identity, objectives, scope, success criteria |
| `docs/agent-responsibilities.md` | Complete role definitions and boundaries |
| `docs/agent-model-matrix.md` | Model recommendations per agent (all UNVERIFIED) |
| `docs/agent-workflow.md` | Delegation, integration, QA, security review process |
| `docs/development-governance.md` | Approval gates, code quality, testing, completion criteria |
| `docs/roadmap.md` | 7-phase, 26-week high-level plan |
| `docs/tasks.md` | Living task register with status, owners, dependencies |
| `AGENTS.md` | Agent operating instructions (enforced by Build) |
| `opencode.jsonc` | OpenCode project configuration |

---

## 🛡️ Security & Approval Boundaries

**Project Owner Approval Required For:**
- Production deployment
- Destructive database operations
- Deleting production data
- Exposing secrets
- Paid services/purchases
- Real external communications
- Live payment changes

**Build Approval Required For:**
- Architecture changes
- Security policy changes
- Database schema changes
- API contract changes
- Infrastructure changes
- Scope changes

**Standard Development (No Approval):**
- Local development/testing
- Documentation
- Preview deployments
- Running tests/linters
- Dependency updates (same major)

---

## 🤖 Model Assignment (Recommendations — UNVERIFIED)

| Agent | Recommended Model | Provider | Reason |
|-------|-------------------|----------|--------|
| Build | `nvidia/nemotron-3-ultra-550b` | NVIDIA | Current session; strong reasoning |
| Product Analyst | `google/gemini-4-carbon` | Google | Analysis, documentation |
| Architect | `nvidia/nemotron-3-ultra-550b` | NVIDIA | Deep reasoning, trade-offs |
| Database | `ollama/qwen2.5-coder:7b` | Local | Coding-specialized, no quota |
| Backend | `ollama/qwen2.5-coder:7b` | Local | High-volume coding |
| Frontend | `ollama/qwen2.5-coder:7b` | Local | High-volume coding |
| QA | `google/gemini-flash-latest` | Google | Fast, systematic |
| Security Reviewer | `google/gemini-4-carbon` | Google | Deep security analysis |
| DevOps | `google/gemini-flash-latest` | Google | Config + analysis mix |

**All capabilities UNVERIFIED** — Require test tasks in first session.

---

## 📝 Next Steps for Project Owner

1. **Review this setup** — Confirm structure matches expectations
2. **Start fresh OpenCode session** — `opencode` in `E:\OpenCode\Platform`
3. **Assign models** — Review `docs/agent-model-matrix.md` and instruct Build
4. **Kick off Phase 1** — Instruct Build: "Begin Phase 1: Create ADRs and database schema. Delegate to Architect and Database Engineer."
5. **Monitor via task register** — Build updates `docs/tasks.md` with progress

---

## 📞 Support

- **OpenCode Docs**: https://opencode.ai/docs/
- **OpenCode Config Schema**: https://opencode.ai/config.json
- **Project Issues**: Managed via task register (`docs/tasks.md`) and GitHub Issues (when repo initialized)

---

*ERVION Technologies — Building with coordinated, verified, secure AI engineering.* 
 