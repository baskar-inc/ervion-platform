# ERVION Technologies — Project Charter

## 1. Identity

- **Organization**: ERVION Technologies
- **Platform Name**: ERVION
- **Project Directory**: `platform` (current working directory)
- **Project Type**: New development from scratch

## 2. Objectives

Build a complete, professional, reliable, production-oriented online platform under the ERVION brand that serves students with online courses and internship opportunities, managed by a central administrator.

## 3. Target Audience

**Primary**: Students seeking education and career opportunities
- Course discovery and enrollment
- Learning progress tracking
- Assessments and certifications
- Internship discovery and applications

**Secondary**: Central Administrator (single)
- Platform content management
- Student management
- Application review
- Reports and settings

## 4. Initial Scope

### Student Functionality
- Registration, login, profile management
- Education and skills information
- Course discovery, enrollment, learning
- Course sections, lessons, progress tracking
- Assessments and results
- Certificates (where eligibility met)
- Internship discovery and applications
- Application status tracking
- Notifications

### Administrator Functionality
- Administrative dashboard
- Student management
- Course and category management
- Course content management (sections, lessons, assessments)
- Enrollment management
- Assessment management
- Certificate management
- Internship listing management
- Internship application review
- Application status management
- Reports and platform settings

### Explicitly Out of Initial Scope
- Employer self-service portal
- Instructor self-service portal
- Payment integration (design for future, don't implement)
- Live video streaming
- Real-time chat/messaging
- Mobile applications
- AI-powered features (recommendations, content generation)
- Multi-language support
- Advanced analytics/BI

## 5. Infrastructure Strategy

**Free-First Approach**
- Maximize free tiers: Vercel, Supabase, GitHub Actions
- Document every limitation and upgrade trigger
- Clear path to affordable production infrastructure
- No paid services without explicit Project Owner approval

**Candidate Stack** (to be validated by Architect/DevOps)
- Frontend: Next.js + TypeScript on Vercel
- Backend: Next.js API Routes / Server Actions / tRPC
- Database: PostgreSQL via Supabase
- Auth: Supabase Auth
- Storage: Supabase Storage (certificates, avatars)
- Video: External embeds only (YouTube, Vimeo)
- CI/CD: GitHub Actions

## 6. Operating Principles

1. **Quality over speed** — Verified, tested, secure code
2. **Free-tier discipline** — Know limits before hitting them
3. **Documentation as code** — ADRs, specs, runbooks version-controlled
4. **Security by default** — RLS, validation, least privilege
5. **Single source of truth** — Repository state, not chat history
6. **Honest reporting** — Evidence-based, no assumptions
7. **Realistic scoping** — Initial release must be shippable

## 7. Success Criteria for Initial Release

- Student can register, browse courses, enroll, complete lessons, take assessments, earn certificate
- Student can browse internships, apply, track status
- Admin can manage all content through dashboard
- All critical paths have automated test coverage
- Security review passes with no Critical/High findings
- Deploys to free-tier production and operates within limits
- Documented runbooks for deployment, backup, recovery

## 8. Governance

- **Project Owner**: Final authority on scope, priorities, approvals
- **Build Coordinator**: Technical execution, agent coordination, quality gates
- **Specialist Agents**: Domain expertise within defined boundaries
- **Decision Log**: All material decisions recorded in ADRs

## 9. Timeline Philosophy

No fixed deadlines. Progress measured by:
- Verified, integrated, tested features
- Documentation completeness
- Security posture
- Operational readiness

---

*This charter guides all project decisions. Agents must align work with these principles.*