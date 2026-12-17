# ERVION Platform — Database Schema Documentation

**Version:** 1.0  
**Source:** ADR-005 (Database ORM Decision)  
**Generated:** 2026-12-17  
**Owner:** Database Engineer

---

## Table of Contents

1. [ER Diagram](#er-diagram)
2. [Enum Definitions](#enum-definitions)
3. [Table Definitions](#table-definitions)
4. [Relationships & Cascade Rules](#relationships--cascade-rules)
5. [Indexes & Performance Rationale](#indexes--performance-rationale)
6. [Row Level Security (RLS) Policies](#row-level-security-rls-policies)
7. [Migration Strategy](#migration-strategy)
8. [Data Integrity & Constraints](#data-integrity--constraints)

---

## ER Diagram

```mermaid
erDiagram
    USER ||--o| PROFILE : has
    USER ||--o{ ENROLLMENT : enrolls
    USER ||--o{ ASSESSMENT_ATTEMPT : attempts
    USER ||--o{ CERTIFICATE : earns
    USER ||--o{ CERTIFICATE : issues
    USER ||--o{ INTERNSHIP_APPLICATION : applies
    USER ||--o{ NOTIFICATION : receives
    
    CATEGORY ||--o{ COURSE : contains
    COURSE ||--o{ SECTION : has
    SECTION ||--o{ LESSON : contains
    COURSE ||--o{ ENROLLMENT : enrolled_in
    COURSE ||--o{ ASSESSMENT : has
    COURSE ||--o{ CERTIFICATE : certifies
    
    ENROLLMENT ||--o{ LESSON_PROGRESS : tracks
    ASSESSMENT ||--o{ QUESTION : contains
    ASSESSMENT ||--o{ ASSESSMENT_ATTEMPT : attempted_via
    INTERNSHIP ||--o{ INTERNSHIP_APPLICATION : receives
    
    PROFILE {
        uuid id PK
        uuid user_id FK,UK
        string full_name
        string avatar_url
        string bio
        string education
        string[] skills
        enum role
        string timezone
        timestamp created_at
        timestamp updated_at
    }
    
    USER {
        uuid id PK
        string email UK
        string encrypted_password
        timestamp email_confirmed_at
        timestamp created_at
        timestamp updated_at
    }
    
    CATEGORY {
        uuid id PK
        string name UK
        string slug UK
        string description
        string icon
        int sort_order
        timestamp created_at
        timestamp updated_at
    }
    
    COURSE {
        uuid id PK
        uuid category_id FK
        string title
        string slug UK
        string description
        string thumbnail_url
        enum level
        int duration
        boolean is_published
        timestamp created_at
        timestamp updated_at
    }
    
    SECTION {
        uuid id PK
        uuid course_id FK
        string title
        string description
        int sort_order
        timestamp created_at
        timestamp updated_at
    }
    
    LESSON {
        uuid id PK
        uuid section_id FK
        string title
        text content
        string video_url
        enum video_provider
        int duration
        int sort_order
        boolean is_free
        timestamp created_at
        timestamp updated_at
    }
    
    ENROLLMENT {
        uuid id PK
        uuid user_id FK
        uuid course_id FK
        enum status
        int progress
        timestamp enrolled_at
        timestamp completed_at
    }
    
    LESSON_PROGRESS {
        uuid id PK
        uuid enrollment_id FK
        uuid lesson_id FK
        boolean completed
        timestamp completed_at
        timestamp created_at
        timestamp updated_at
    }
    
    ASSESSMENT {
        uuid id PK
        uuid course_id FK
        string title
        string description
        enum type
        int passing_score
        int time_limit
        int sort_order
        timestamp created_at
        timestamp updated_at
    }
    
    QUESTION {
        uuid id PK
        uuid assessment_id FK
        enum type
        text text
        json options
        json correct_answer
        int points
        int sort_order
        timestamp created_at
        timestamp updated_at
    }
    
    ASSESSMENT_ATTEMPT {
        uuid id PK
        uuid user_id FK
        uuid assessment_id FK
        json answers
        int score
        enum status
        timestamp started_at
        timestamp submitted_at
        timestamp graded_at
        uuid grader_id
    }
    
    CERTIFICATE {
        uuid id PK
        uuid user_id FK
        uuid course_id FK,NULL
        string certificate_number UK
        timestamp issued_at
        timestamp verified_at
        uuid issued_by_id FK,NULL
        boolean issued_without_course
    }
    
    INTERNSHIP {
        uuid id PK
        string title
        string company_name
        string company_logo
        string location
        enum type
        string duration
        string stipend
        text description
        string[] requirements
        string application_url
        timestamp deadline
        boolean is_published
        timestamp created_at
        timestamp updated_at
    }
    
    INTERNSHIP_APPLICATION {
        uuid id PK
        uuid user_id FK
        uuid internship_id FK
        text cover_letter
        string resume_url
        json custom_answers
        enum status
        timestamp submitted_at
        timestamp reviewed_at
        uuid reviewed_by
    }
    
    NOTIFICATION {
        uuid id PK
        uuid user_id FK
        enum type
        string title
        string message
        json data
        boolean read
        timestamp created_at
    }
```

---

## Enum Definitions

### Role (Profile)
| Value | Description |
|-------|-------------|
| `STUDENT` | Default role for all registered users |
| `ADMIN` | Platform administrator with full access |

### CourseLevel (Course)
| Value | Description |
|-------|-------------|
| `BEGINNER` | Entry-level course, no prerequisites |
| `INTERMEDIATE` | Requires foundational knowledge |
| `ADVANCED` | Expert-level content |

### VideoProvider (Lesson)
| Value | Description |
|-------|-------------|
| `YOUTUBE` | YouTube embedded video |
| `VIMEO` | Vimeo embedded video |

### EnrollmentStatus (Enrollment)
| Value | Description |
|-------|-------------|
| `ACTIVE` | Student currently enrolled and learning |
| `COMPLETED` | All lessons/assessments finished |
| `DROPPED` | Student withdrew from course |

### AssessmentType (Assessment)
| Value | Description |
|-------|-------------|
| `QUIZ` | Auto-graded multiple choice/true-false |
| `ASSIGNMENT` | Submitted work, manually graded |
| `PROJECT` | Capstone project, manually graded |

### QuestionType (Question)
| Value | Description |
|-------|-------------|
| `MULTIPLE_CHOICE` | Single/multiple correct from options |
| `TRUE_FALSE` | Boolean answer |
| `SHORT_ANSWER` | Text response, manual grading |
| `CODE` | Code submission, manual/auto grading |

### AttemptStatus (AssessmentAttempt)
| Value | Description |
|-------|-------------|
| `IN_PROGRESS` | Student started but not submitted |
| `SUBMITTED` | Awaiting grading |
| `GRADED` | Graded but pass/fail not determined |
| `PASSED` | Score ≥ passingScore |
| `FAILED` | Score < passingScore |

### InternshipType (Internship)
| Value | Description |
|-------|-------------|
| `REMOTE` | Work from anywhere |
| `ONSITE` | Physical office location |
| `HYBRID` | Mix of remote and onsite |

### ApplicationStatus (InternshipApplication)
| Value | Description |
|-------|-------------|
| `SUBMITTED` | Just applied |
| `UNDER_REVIEW` | Admin reviewing |
| `SHORTLISTED` | Selected for next round |
| `INTERVIEW_SCHEDULED` | Interview arranged |
| `OFFERED` | Offer extended |
| `REJECTED` | Not selected |
| `WITHDRAWN` | Student withdrew application |

### NotificationType (Notification)
| Value | Description |
|-------|-------------|
| `ENROLLMENT_CONFIRMED` | Course enrollment successful |
| `LESSON_COMPLETED` | Lesson marked complete |
| `COURSE_COMPLETED` | All requirements met |
| `ASSESSMENT_GRADED` | Assessment result available |
| `CERTIFICATE_ISSUED` | Certificate generated |
| `APPLICATION_SUBMITTED` | Internship application received |
| `APPLICATION_STATUS_CHANGED` | Status update on application |
| `SYSTEM` | General platform announcements |

---

## Table Definitions

### 1. `users` (Supabase Auth + Public Extension)

**Note:** `users` table is managed by Supabase Auth in `auth` schema. The Prisma `User` model maps to a public view or extension for application-level relations.

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Unique identifier (matches `auth.users.id`) |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL | — | User's email address |
| `encrypted_password` | TEXT | NOT NULL | — | Managed by Supabase Auth |
| `email_confirmed_at` | TIMESTAMPTZ | NULLABLE | NULL | Email verification timestamp |
| `created_at` | TIMESTAMPTZ | NOT NULL | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NOT NULL | `now()` | Last update (trigger) |

**Indexes:**
- Primary Key: `id`
- Unique: `email`

**Relations:**
- One-to-One → `profiles` (via `user_id`)
- One-to-Many → `enrollments`, `assessment_attempts`, `certificates`, `internship_applications`, `notifications`

---

### 2. `profiles`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Profile identifier |
| `user_id` | UUID | UNIQUE, FK → users.id, NOT NULL | — | Links to auth user |
| `full_name` | VARCHAR(255) | NOT NULL | — | Display name |
| `avatar_url` | TEXT | NULLABLE | NULL | Supabase Storage URL |
| `bio` | TEXT | NULLABLE | NULL | User biography |
| `education` | TEXT | NULLABLE | NULL | Education background |
| `skills` | TEXT[] | NOT NULL | `'{}'` | Array of skill strings |
| `role` | role_enum | NOT NULL | `'STUDENT'` | `STUDENT` or `ADMIN` |
| `timezone` | VARCHAR(50) | NOT NULL | `'Asia/Kolkata'` | User's timezone (IANA format) |
| `created_at` | TIMESTAMPTZ | NOT NULL | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NOT NULL | `now()` | Last update (trigger) |

**Indexes:**
- Primary Key: `id`
- Unique: `user_id`
- Index: `idx_profiles_role` ON `role`

**Foreign Keys:**
- `user_id` → `users.id` ON DELETE CASCADE

**Check Constraints:**
- `role` ∈ (`'STUDENT'`, `'ADMIN'`)
- `timezone` valid IANA timezone identifier (validated at application level)

---

### 3. `categories`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Category identifier |
| `name` | VARCHAR(100) | UNIQUE, NOT NULL | — | Display name |
| `slug` | VARCHAR(100) | UNIQUE, NOT NULL | — | URL-friendly identifier |
| `description` | TEXT | NULLABLE | NULL | Category description |
| `icon` | VARCHAR(100) | NULLABLE | NULL | Icon identifier (e.g., lucide icon name) |
| `sort_order` | INTEGER | NOT NULL | `0` | Display ordering |
| `created_at` | TIMESTAMPTZ | NOT NULL | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NOT NULL | `now()` | Last update (trigger) |

**Indexes:**
- Primary Key: `id`
- Unique: `name`, `slug`

---

### 4. `courses`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Course identifier |
| `category_id` | UUID | FK → categories.id, NOT NULL | — | Category reference |
| `title` | VARCHAR(255) | NOT NULL | — | Course title |
| `slug` | VARCHAR(255) | UNIQUE, NOT NULL | — | URL-friendly identifier |
| `description` | TEXT | NOT NULL | — | Full course description |
| `thumbnail_url` | TEXT | NULLABLE | NULL | Cover image URL |
| `level` | course_level_enum | NOT NULL | `'BEGINNER'` | Difficulty level |
| `duration` | INTEGER | NULLABLE | NULL | Estimated hours to complete |
| `is_published` | BOOLEAN | NOT NULL | `false` | Visible to students |
| `created_at` | TIMESTAMPTZ | NOT NULL | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NOT NULL | `now()` | Last update (trigger) |

**Indexes:**
- Primary Key: `id`
- Unique: `slug`
- Index: `idx_courses_category_id` ON `category_id`
- Index: `idx_courses_is_published` ON `is_published`

**Foreign Keys:**
- `category_id` → `categories.id` ON DELETE RESTRICT

**Check Constraints:**
- `level` ∈ (`'BEGINNER'`, `'INTERMEDIATE'`, `'ADVANCED'`)
- `duration` > 0 (when not null)

---

### 5. `sections`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Section identifier |
| `course_id` | UUID | FK → courses.id, NOT NULL | — | Parent course |
| `title` | VARCHAR(255) | NOT NULL | — | Section title |
| `description` | TEXT | NULLABLE | NULL | Section overview |
| `sort_order` | INTEGER | NOT NULL | `0` | Display order within course |
| `created_at` | TIMESTAMPTZ | NOT NULL | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NOT NULL | `now()` | Last update (trigger) |

**Indexes:**
- Primary Key: `id`
- Index: `idx_sections_course_id` ON `course_id`

**Foreign Keys:**
- `course_id` → `courses.id` ON DELETE CASCADE

---

### 6. `lessons`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Lesson identifier |
| `section_id` | UUID | FK → sections.id, NOT NULL | — | Parent section |
| `title` | VARCHAR(255) | NOT NULL | — | Lesson title |
| `content` | TEXT | NOT NULL | — | Markdown content |
| `video_url` | TEXT | NULLABLE | NULL | YouTube/Vimeo embed URL |
| `video_provider` | video_provider_enum | NULLABLE | NULL | `YOUTUBE` or `VIMEO` |
| `duration` | INTEGER | NULLABLE | NULL | Video duration in seconds |
| `sort_order` | INTEGER | NOT NULL | `0` | Display order within section |
| `is_free` | BOOLEAN | NOT NULL | `false` | Accessible without enrollment |
| `created_at` | TIMESTAMPTZ | NOT NULL | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NOT NULL | `now()` | Last update (trigger) |

**Indexes:**
- Primary Key: `id`
- Index: `idx_lessons_section_id` ON `section_id`

**Foreign Keys:**
- `section_id` → `sections.id` ON DELETE CASCADE

**Check Constraints:**
- `video_provider` ∈ (`'YOUTUBE'`, `'VIMEO'`) when not null
- `duration` > 0 (when not null)

---

### 7. `enrollments`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Enrollment identifier |
| `user_id` | UUID | FK → users.id, NOT NULL | — | Enrolled student |
| `course_id` | UUID | FK → courses.id, NOT NULL | — | Enrolled course |
| `status` | enrollment_status_enum | NOT NULL | `'ACTIVE'` | Current status |
| `progress` | INTEGER | NOT NULL | `0` | Completion percentage (0-100) |
| `enrolled_at` | TIMESTAMPTZ | NOT NULL | `now()` | Enrollment timestamp |
| `completed_at` | TIMESTAMPTZ | NULLABLE | NULL | Completion timestamp |

**Indexes:**
- Primary Key: `id`
- Unique: `uq_enrollments_user_course` ON (`user_id`, `course_id`)
- Index: `idx_enrollments_user_id` ON `user_id`
- Index: `idx_enrollments_course_id` ON `course_id`

**Foreign Keys:**
- `user_id` → `users.id` ON DELETE CASCADE
- `course_id` → `courses.id` ON DELETE CASCADE

**Check Constraints:**
- `status` ∈ (`'ACTIVE'`, `'COMPLETED'`, `'DROPPED'`)
- `progress` BETWEEN 0 AND 100

---

### 8. `lesson_progress`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Progress record identifier |
| `enrollment_id` | UUID | FK → enrollments.id, NOT NULL | — | Parent enrollment |
| `lesson_id` | UUID | FK → lessons.id, NOT NULL | — | Completed lesson |
| `completed` | BOOLEAN | NOT NULL | `false` | Completion flag |
| `completed_at` | TIMESTAMPTZ | NULLABLE | NULL | Completion timestamp |
| `created_at` | TIMESTAMPTZ | NOT NULL | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NOT NULL | `now()` | Last update (trigger) |

**Indexes:**
- Primary Key: `id`
- Unique: `uq_lesson_progress_enrollment_lesson` ON (`enrollment_id`, `lesson_id`)

**Foreign Keys:**
- `enrollment_id` → `enrollments.id` ON DELETE CASCADE
- `lesson_id` → `lessons.id` ON DELETE CASCADE

---

### 9. `assessments`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Assessment identifier |
| `course_id` | UUID | FK → courses.id, NOT NULL | — | Parent course |
| `title` | VARCHAR(255) | NOT NULL | — | Assessment title |
| `description` | TEXT | NULLABLE | NULL | Instructions/overview |
| `type` | assessment_type_enum | NOT NULL | `'QUIZ'` | Assessment type |
| `passing_score` | INTEGER | NOT NULL | `70` | Minimum percentage to pass |
| `time_limit` | INTEGER | NULLABLE | NULL | Minutes allowed (null = unlimited) |
| `sort_order` | INTEGER | NOT NULL | `0` | Display order within course |
| `created_at` | TIMESTAMPTZ | NOT NULL | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NOT NULL | `now()` | Last update (trigger) |

**Indexes:**
- Primary Key: `id`
- Index: `idx_assessments_course_id` ON `course_id`

**Foreign Keys:**
- `course_id` → `courses.id` ON DELETE CASCADE

**Check Constraints:**
- `type` ∈ (`'QUIZ'`, `'ASSIGNMENT'`, `'PROJECT'`)
- `passing_score` BETWEEN 0 AND 100
- `time_limit` > 0 (when not null)

---

### 10. `questions`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Question identifier |
| `assessment_id` | UUID | FK → assessments.id, NOT NULL | — | Parent assessment |
| `type` | question_type_enum | NOT NULL | — | Question format |
| `text` | TEXT | NOT NULL | — | Question prompt |
| `options` | JSONB | NULLABLE | NULL | Choices for MULTIPLE_CHOICE |
| `correct_answer` | JSONB | NULLABLE | NULL | Answer key for auto-grading |
| `points` | INTEGER | NOT NULL | `1` | Weight in total score |
| `sort_order` | INTEGER | NOT NULL | `0` | Display order |
| `created_at` | TIMESTAMPTZ | NOT NULL | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NOT NULL | `now()` | Last update (trigger) |

**Indexes:**
- Primary Key: `id`
- Index: `idx_questions_assessment_id` ON `assessment_id`

**Foreign Keys:**
- `assessment_id` → `assessments.id` ON DELETE CASCADE

**Check Constraints:**
- `type` ∈ (`'MULTIPLE_CHOICE'`, `'TRUE_FALSE'`, `'SHORT_ANSWER'`, `'CODE'`)
- `points` > 0

**JSON Structure Examples:**

`options` (MULTIPLE_CHOICE):
```json
[
  {"id": "a", "text": "Option A"},
  {"id": "b", "text": "Option B"},
  {"id": "c", "text": "Option C"},
  {"id": "d", "text": "Option D"}
]
```

`correct_answer`:
```json
// MULTIPLE_CHOICE (single)
{"type": "single", "answer": "b"}

// MULTIPLE_CHOICE (multiple)
{"type": "multiple", "answer": ["a", "c"]}

// TRUE_FALSE
{"type": "boolean", "answer": true}

// SHORT_ANSWER / CODE
{"type": "text", "answer": "expected response", "caseSensitive": false}
```

---

### 11. `assessment_attempts`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Attempt identifier |
| `user_id` | UUID | FK → users.id, NOT NULL | — | Student attempting |
| `assessment_id` | UUID | FK → assessments.id, NOT NULL | — | Assessment being taken |
| `answers` | JSONB | NOT NULL | — | Student's submitted answers |
| `score` | INTEGER | NULLABLE | NULL | Calculated percentage |
| `status` | attempt_status_enum | NOT NULL | `'IN_PROGRESS'` | Current state |
| `started_at` | TIMESTAMPTZ | NOT NULL | `now()` | Attempt start time |
| `submitted_at` | TIMESTAMPTZ | NULLABLE | NULL | Submission timestamp |
| `graded_at` | TIMESTAMPTZ | NULLABLE | NULL | Grading completion |
| `grader_id` | UUID | NULLABLE, FK → users.id | NULL | Admin who graded |

**Indexes:**
- Primary Key: `id`
- Index: `idx_assessment_attempts_user_id` ON `user_id`
- Index: `idx_assessment_attempts_assessment_id` ON `assessment_id`

**Foreign Keys:**
- `user_id` → `users.id` ON DELETE CASCADE
- `assessment_id` → `assessments.id` ON DELETE CASCADE
- `grader_id` → `users.id` ON DELETE SET NULL

**Check Constraints:**
- `status` ∈ (`'IN_PROGRESS'`, `'SUBMITTED'`, `'GRADED'`, `'PASSED'`, `'FAILED'`)
- `score` BETWEEN 0 AND 100 (when not null)

**JSON Structure (`answers`):**
```json
{
  "questionId1": "selected_option_id",
  "questionId2": ["option_a", "option_c"],
  "questionId3": "text response",
  "questionId4": "console.log('code')"
}
```

---

### 12. `certificates`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Certificate identifier |
| `user_id` | UUID | FK → users.id, NOT NULL | — | Recipient (student) |
| `course_id` | UUID | FK → courses.id, NULLABLE | NULL | Certified course (NULL for admin-issued without course) |
| `certificate_number` | VARCHAR(50) | UNIQUE, NOT NULL | — | Verification code (e.g., `ERV-2026-ABC123`) |
| `issued_at` | TIMESTAMPTZ | NOT NULL | `now()` | Issuance timestamp |
| `verified_at` | TIMESTAMPTZ | NULLABLE | NULL | Last verification timestamp |
| `issued_by_id` | UUID | FK → users.id, NULLABLE | NULL | Admin who issued (if manual/admin-issued) |
| `issued_without_course` | BOOLEAN | NOT NULL | `false` | TRUE if admin-issued without course enrollment |

**Indexes:**
- Primary Key: `id`
- Unique: `certificate_number`
- Index: `idx_certificates_user_id` ON `user_id`
- Index: `idx_certificates_course_id` ON `course_id`
- Index: `idx_certificates_issued_by_id` ON `issued_by_id`

**Foreign Keys:**
- `user_id` → `users.id` ON DELETE CASCADE
- `course_id` → `courses.id` ON DELETE SET NULL
- `issued_by_id` → `users.id` ON DELETE SET NULL

**Certificate Number Format:** `ERV-{YEAR}-{RANDOM8}` (e.g., `ERV-2026-X7K9M2P1`)

**Issuance Modes:**
1. **Course Completion (Standard)**: `course_id` set, `issued_without_course = false`, `issued_by_id` = system/service role
2. **Admin Manual Issuance**: `course_id` = NULL, `issued_without_course = true`, `issued_by_id` = admin user ID

---

### 13. `internships`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Internship identifier |
| `title` | VARCHAR(255) | NOT NULL | — | Position title |
| `company_name` | VARCHAR(255) | NOT NULL | — | Employer name |
| `company_logo` | TEXT | NULLABLE | NULL | Logo URL (Supabase Storage) |
| `location` | VARCHAR(255) | NOT NULL | — | City/Country or "Remote" |
| `type` | internship_type_enum | NOT NULL | — | Work arrangement |
| `duration` | VARCHAR(50) | NOT NULL | — | e.g., "3 months", "6 weeks" |
| `stipend` | VARCHAR(100) | NULLABLE | NULL | e.g., "₹10,000/month", "Unpaid" |
| `description` | TEXT | NOT NULL | — | Full description (Markdown) |
| `requirements` | TEXT[] | NOT NULL | `'{}'` | Required skills/qualifications |
| `application_url` | TEXT | NULLABLE | NULL | External application link |
| `deadline` | TIMESTAMPTZ | NULLABLE | NULL | Application deadline |
| `is_published` | BOOLEAN | NOT NULL | `false` | Visible to students |
| `created_at` | TIMESTAMPTZ | NOT NULL | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NOT NULL | `now()` | Last update (trigger) |

**Indexes:**
- Primary Key: `id`
- Index: `idx_internships_is_published` ON `is_published`
- Index: `idx_internships_deadline` ON `deadline`

**Check Constraints:**
- `type` ∈ (`'REMOTE'`, `'ONSITE'`, `'HYBRID'`)

---

### 14. `internship_applications`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Application identifier |
| `user_id` | UUID | FK → users.id, NOT NULL | — | Applicant |
| `internship_id` | UUID | FK → internships.id, NOT NULL | — | Applied internship |
| `cover_letter` | TEXT | NULLABLE | NULL | Motivation letter |
| `resume_url` | TEXT | NULLABLE | NULL | Supabase Storage URL |
| `custom_answers` | JSONB | NULLABLE | NULL | Answers to custom questions |
| `status` | application_status_enum | NOT NULL | `'SUBMITTED'` | Current status |
| `submitted_at` | TIMESTAMPTZ | NOT NULL | `now()` | Submission timestamp |
| `reviewed_at` | TIMESTAMPTZ | NULLABLE | NULL | Review completion |
| `reviewed_by` | UUID | NULLABLE, FK → users.id | NULL | Admin reviewer |

**Indexes:**
- Primary Key: `id`
- Unique: `uq_applications_user_internship` ON (`user_id`, `internship_id`)
- Index: `idx_applications_user_id` ON `user_id`
- Index: `idx_applications_internship_id` ON `internship_id`
- Index: `idx_applications_status` ON `status`

**Foreign Keys:**
- `user_id` → `users.id` ON DELETE CASCADE
- `internship_id` → `internships.id` ON DELETE CASCADE
- `reviewed_by` → `users.id` ON DELETE SET NULL

**Check Constraints:**
- `status` ∈ (`'SUBMITTED'`, `'UNDER_REVIEW'`, `'SHORTLISTED'`, `'INTERVIEW_SCHEDULED'`, `'OFFERED'`, `'REJECTED'`, `'WITHDRAWN'`)

---

### 15. `notifications`

| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | UUID | PK, NOT NULL | `uuid_generate_v4()` | Notification identifier |
| `user_id` | UUID | FK → users.id, NOT NULL | — | Recipient |
| `type` | notification_type_enum | NOT NULL | — | Notification category |
| `title` | VARCHAR(255) | NOT NULL | — | Brief title |
| `message` | TEXT | NOT NULL | — | Full message |
| `data` | JSONB | NULLABLE | NULL | Additional context (links, IDs) |
| `read` | BOOLEAN | NOT NULL | `false` | Read status |
| `created_at` | TIMESTAMPTZ | NOT NULL | `now()` | Creation timestamp |

**Indexes:**
- Primary Key: `id`
- Index: `idx_notifications_user_id` ON `user_id`
- Index: `idx_notifications_read` ON `read`
- Composite Index: `idx_notifications_user_read_created` ON (`user_id`, `read`, `created_at` DESC)

**Foreign Keys:**
- `user_id` → `users.id` ON DELETE CASCADE

**Check Constraints:**
- `type` ∈ (`'ENROLLMENT_CONFIRMED'`, `'LESSON_COMPLETED'`, `'COURSE_COMPLETED'`, `'ASSESSMENT_GRADED'`, `'CERTIFICATE_ISSUED'`, `'APPLICATION_SUBMITTED'`, `'APPLICATION_STATUS_CHANGED'`, `'SYSTEM'`)

---

## Relationships & Cascade Rules

| Parent Table | Child Table | Relationship | On Delete | Notes |
|--------------|-------------|--------------|-----------|-------|
| `users` | `profiles` | 1:1 | CASCADE | Profile deleted when user deleted |
| `users` | `enrollments` | 1:N | CASCADE | Enrollments removed with user |
| `users` | `assessment_attempts` | 1:N | CASCADE | Attempts removed with user |
| `users` | `certificates` | 1:N | CASCADE | Certificates removed with user |
| `users` | `internship_applications` | 1:N | CASCADE | Applications removed with user |
| `users` | `notifications` | 1:N | CASCADE | Notifications removed with user |
| `categories` | `courses` | 1:N | RESTRICT | Prevent category deletion if courses exist |
| `courses` | `sections` | 1:N | CASCADE | Sections deleted with course |
| `courses` | `enrollments` | 1:N | CASCADE | Enrollments deleted with course |
| `courses` | `assessments` | 1:N | CASCADE | Assessments deleted with course |
| `courses` | `certificates` | 1:N | SET NULL | Certificates retain record, course_id cleared |
| `users` (as issuer) | `certificates` | 1:N | SET NULL | Issuer reference cleared if admin deleted |
| `sections` | `lessons` | 1:N | CASCADE | Lessons deleted with section |
| `enrollments` | `lesson_progress` | 1:N | CASCADE | Progress deleted with enrollment |
| `assessments` | `questions` | 1:N | CASCADE | Questions deleted with assessment |
| `assessments` | `assessment_attempts` | 1:N | CASCADE | Attempts deleted with assessment |
| `internships` | `internship_applications` | 1:N | CASCADE | Applications deleted with internship |

**Join Tables (Implicit via Prisma Relations):**
- No explicit many-to-many join tables in current schema
- `Course` ↔ `Category`: Many-to-One via `category_id`
- `Enrollment` links `User` ↔ `Course` with payload (status, progress)

---

## Indexes & Performance Rationale

### Primary Indexes (Automatic)
All tables have Primary Key indexes on `id` (UUID).

### Unique Constraints (Automatic Indexes)
| Table | Columns | Purpose |
|-------|---------|---------|
| `users` | `email` | Auth lookup, uniqueness |
| `profiles` | `user_id` | 1:1 enforcement |
| `categories` | `name`, `slug` | Lookup by name/slug |
| `courses` | `slug` | Public URL routing |
| `enrollments` | (`user_id`, `course_id`) | Prevent duplicate enrollment |
| `lesson_progress` | (`enrollment_id`, `lesson_id`) | Prevent duplicate progress |
| `certificates` | `certificate_number` | Public verification |
| `internship_applications` | (`user_id`, `internship_id`) | Prevent duplicate application |

### Foreign Key Indexes (Explicit)
| Table | Index Name | Columns | Query Pattern |
|-------|------------|---------|---------------|
| `courses` | `idx_courses_category_id` | `category_id` | Category course listing |
| `courses` | `idx_courses_is_published` | `is_published` | Public course catalog |
| `sections` | `idx_sections_course_id` | `course_id` | Course curriculum loading |
| `lessons` | `idx_lessons_section_id` | `section_id` | Section lesson listing |
| `enrollments` | `idx_enrollments_user_id` | `user_id` | Student dashboard (my courses) |
| `enrollments` | `idx_enrollments_course_id` | `course_id` | Course enrollment analytics |
| `assessments` | `idx_assessments_course_id` | `course_id` | Course assessment listing |
| `questions` | `idx_questions_assessment_id` | `assessment_id` | Assessment question loading |
| `assessment_attempts` | `idx_assessment_attempts_user_id` | `user_id` | Student attempt history |
| `assessment_attempts` | `idx_assessment_attempts_assessment_id` | `assessment_id` | Assessment analytics |
| `certificates` | `idx_certificates_user_id` | `user_id` | Student certificate listing |
| `certificates` | `idx_certificates_course_id` | `course_id` | Course certificate analytics |
| `certificates` | `idx_certificates_issued_by_id` | `issued_by_id` | Admin issuance audit trail |
| `internships` | `idx_internships_is_published` | `is_published` | Public internship listing |
| `internships` | `idx_internships_deadline` | `deadline` | Expiring soon queries |
| `internship_applications` | `idx_applications_user_id` | `user_id` | Student application history |
| `internship_applications` | `idx_applications_internship_id` | `internship_id` | Admin review queue |
| `internship_applications` | `idx_applications_status` | `status` | Status filtering |
| `notifications` | `idx_notifications_user_id` | `user_id` | User notification feed |
| `notifications` | `idx_notifications_read` | `read` | Unread count/badge |
| `notifications` | `idx_notifications_user_read_created` | (`user_id`, `read`, `created_at` DESC) | Paginated notification feed |
| `profiles` | `idx_profiles_role` | `role` | Admin user listing |

### Composite Indexes for Dashboard Queries
```sql
-- Student dashboard: my active enrollments with progress
CREATE INDEX idx_enrollments_user_status_progress 
ON enrollments (user_id, status, progress DESC);

-- Admin: pending applications by status
CREATE INDEX idx_applications_internship_status 
ON internship_applications (internship_id, status);

-- Course completion check: all lessons done
CREATE INDEX idx_lesson_progress_enrollment_completed 
ON lesson_progress (enrollment_id, completed) 
WHERE completed = true;
```

---

## Row Level Security (RLS) Policies

**All policies defined in `docs/database/rls-policies.sql`** — This section summarizes the policy strategy.

### RLS Enablement
```sql
-- Enable RLS on all application tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE internships ENABLE ROW LEVEL SECURITY;
ALTER TABLE internship_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
-- Note: users table managed by Supabase Auth; categories, courses, sections, lessons, 
-- assessments, questions are admin-managed (service role access)
```

### Policy Matrix

| Table | Student (Own) | Admin (All) | Public | Service Role |
|-------|---------------|-------------|--------|--------------|
| `profiles` | SELECT, UPDATE (own) | ALL | — | ALL |
| `enrollments` | SELECT, INSERT (own) | ALL | — | ALL |
| `lesson_progress` | SELECT, UPDATE (own) | ALL | — | ALL |
| `assessment_attempts` | SELECT, INSERT (own) | ALL | — | ALL |
| `certificates` | SELECT (own) | ALL (incl. manual issue) | SELECT (verify by number) | ALL |
| `internships` | — | ALL | SELECT (published only) | ALL |
| `internship_applications` | SELECT, INSERT (own) | ALL | — | ALL |
| `notifications` | SELECT, UPDATE (own) | ALL | — | INSERT (system) |
| `categories` | — | ALL | SELECT | ALL |
| `courses` | — | ALL | SELECT (published only) | ALL |
| `sections` | — | ALL | SELECT (via published course) | ALL |
| `lessons` | — | ALL | SELECT (free or enrolled) | ALL |
| `assessments` | — | ALL | SELECT (published course) | ALL |
| `questions` | — | ALL | — | ALL |

### Key Policy Patterns

**Student Own Data (Standard):**
```sql
CREATE POLICY "Users manage own enrollments" ON enrollments
  FOR ALL USING (auth.uid() = user_id);
```

**Admin Access (Via Profiles Role Check):**
```sql
CREATE POLICY "Admins manage all enrollments" ON enrollments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
```

**Public Read (Published Content):**
```sql
CREATE POLICY "Public read published courses" ON courses
  FOR SELECT USING (is_published = true);
```

**Certificate Verification (Public by Number):**
```sql
CREATE POLICY "Public verify certificate by number" ON certificates
  FOR SELECT USING (certificate_number IS NOT NULL);
-- Application must filter by certificate_number explicitly
```

**Admin Manual Certificate Issuance:**
```sql
-- Admins can issue certificates without course enrollment
CREATE POLICY "Admins issue certificates manually" ON certificates
  FOR INSERT WITH CHECK (
    is_admin() AND 
    issued_without_course = true AND
    issued_by_id = auth.uid()
  );

-- Admins can update manually issued certificates
CREATE POLICY "Admins update manual certificates" ON certificates
  FOR UPDATE USING (
    is_admin() AND issued_without_course = true
  )
  WITH CHECK (
    is_admin() AND issued_without_course = true
  );
```

**Note:** Students cannot create/update certificates. Standard course-completion certificates are issued via service role (backend) which bypasses RLS.

**System Notifications (Insert Only):**
```sql
CREATE POLICY "System creates notifications" ON notifications
  FOR INSERT WITH CHECK (true); -- Backend service role
```

---

## Migration Strategy

Per ADR-005 and Development Governance:

### Migration Commands

```bash
# Development: Create new migration
npx prisma migrate dev --name <descriptive_name>

# Generate Prisma Client after schema changes
npx prisma generate

# Production (CI/CD): Apply pending migrations
npx prisma migrate deploy

# Development: Reset database (⚠️ destroys data)
npx prisma migrate reset

# Verify schema drift
npx prisma db pull

# Prisma Studio for debugging
npx prisma studio
```

### Migration Naming Convention
```
YYYYMMDD_description_of_change
```
Examples:
- `20261217_init_schema` — Initial schema
- `20261218_add_certificate_verification` — Add verified_at to certificates
- `20261220_add_notification_composite_index` — Performance index

### CI/CD Pipeline (GitHub Actions)

```yaml
# .github/workflows/ci.yml
- name: Setup Prisma
  run: npx prisma generate

- name: Run migrations (test DB)
  run: npx prisma migrate deploy
  env:
    DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}

- name: Type check
  run: npx tsc --noEmit
```

### Migration Rules

1. **Never modify applied migrations** — Create new migration for changes
2. **No seed data in schema migrations** — Use separate seed script (`prisma/seed.ts`)
3. **Reversible when possible** — Include `down` logic or document rollback
4. **Test locally before committing** — `prisma migrate dev` validates
5. **Review migration SQL** — Check `prisma/migrations/*/migration.sql`
6. **Coordinate with DevOps** — For production `migrate deploy` timing

### Supabase RLS Migrations (Separate from Prisma)

RLS policies managed via Supabase CLI raw SQL migrations:
```
supabase/migrations/
├── 20261217000001_rls_enable.sql
├── 20261217000002_rls_policies.sql
├── 20261217000003_rls_admin_policies.sql
```

Apply with: `supabase db push` or include in CI.

---

## Data Integrity & Constraints

### Database-Level Constraints (Enforced by PostgreSQL)

| Type | Tables | Examples |
|------|--------|----------|
| **NOT NULL** | All required columns | `email`, `full_name`, `title` |
| **UNIQUE** | Business keys | `users.email`, `courses.slug`, `certificates.certificate_number` |
| **CHECK** | Enum validation, ranges | `progress BETWEEN 0 AND 100`, `role IN (...)` |
| **FOREIGN KEY** | All relations | CASCADE/RESTRICT/SET NULL per relationship |
| **PRIMARY KEY** | All tables | `id` UUID |

### Application-Level Validation (Complementary)

| Validation | Location | Tool |
|------------|----------|------|
| Input sanitization | Server Actions | Zod schemas |
| Business rules | Server Actions | TypeScript logic |
| Cross-table integrity | Transactions | Prisma `$transaction` |
| File upload validation | API Routes | MIME type, size limits |

### Trigger Functions (PostgreSQL)

```sql
-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply to all tables with updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-- Repeat for: categories, courses, sections, lessons, 
-- assessments, questions, internships, certificates
```

### Data Retention & Archival

| Table | Retention Policy | Archival Strategy |
|-------|------------------|-------------------|
| `notifications` | 90 days read, 1 year unread | Partition by month, archive old |
| `assessment_attempts` | Permanent (academic record) | — |
| `certificates` | Permanent | — |
| `internship_applications` | 2 years after closure | Archive to cold storage |
| `lesson_progress` | Permanent (progress tracking) | — |

---

## Free-Tier Considerations (Supabase)

| Resource | Free Limit | Current Estimate | Monitoring |
|----------|------------|------------------|------------|
| Database Size | 500 MB | ~50 MB initial | Weekly `pg_database_size` |
| Bandwidth | 2 GB/month | ~200 MB/month | Vercel/Supabase dashboards |
| Auth MAU | 1,000,000 | < 10,000 | Supabase Auth logs |
| Storage | 50 MB | ~10 MB (avatars, resumes) | Supabase Storage |
| Realtime | 200 concurrent | < 50 | Not used initially |

**Optimization Strategies:**
- Use `VARCHAR` with reasonable limits vs `TEXT` where possible
- JSONB for flexible schemas (questions, answers, notification data)
- Composite indexes for dashboard queries (avoid N+1)
- Connection pooling via Prisma Accelerate / Supabase PgBouncer
- Archive old notifications to keep active table small

---

## Questions for Project Owner

1. **Certificate Number Format**: Confirm `ERV-{YEAR}-{RANDOM8}` or prefer different pattern?
2. **Skill Tags**: `skills` in Profile is `String[]` — should this be a separate `skills` table with many-to-many for normalized tagging?
3. **Notification Retention**: 90 days read / 1 year unread — acceptable?
4. **Assessment Time Limits**: Stored as minutes (INTEGER) — need seconds precision?
5. **Internship Requirements**: `String[]` for requirements — need structured schema (skill + proficiency)?
6. **Video Providers**: Only YouTube/Vimeo? Need support for self-hosted or other providers?
7. **Application Custom Answers**: `JSONB` — need schema validation for custom questions per internship?
8. **Profile Avatar**: Supabase Storage bucket naming convention needed?
9. **Course Duration**: Estimated hours as INTEGER — need decimal (e.g., 1.5 hours)?
10. **Timezone Handling**: All timestamps `TIMESTAMPTZ` — confirm UTC storage, user timezone in Profile?

---

## File References

| File | Purpose |
|------|---------|
| `prisma/schema.prisma` | Prisma schema (source of truth) |
| `docs/database/rls-policies.sql` | Raw SQL for Supabase RLS |
| `prisma/migrations/` | Version-controlled migrations |
| `prisma/seed.ts` | Development seed data (separate) |

---

*Document maintained by Database Engineer. Review quarterly or on schema changes.*