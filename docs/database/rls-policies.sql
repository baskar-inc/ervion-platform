-- ============================================================================
-- ERVION Platform — Row Level Security (RLS) Policies
-- Source: ADR-004 (Authentication), ADR-005 (Database ORM)
-- For: Supabase PostgreSQL
-- Generated: 2026-12-17
-- Owner: Database Engineer
-- ============================================================================

-- IMPORTANT: Run these migrations via Supabase CLI, not Prisma
-- Apply order: 1. Enable RLS → 2. Student policies → 3. Admin policies → 4. Public policies

-- ============================================================================
-- SECTION 1: ENABLE ROW LEVEL SECURITY
-- ============================================================================

-- User-facing tables (RLS required)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE internships ENABLE ROW LEVEL SECURITY;
ALTER TABLE internship_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Content tables (admin-managed, public read where published)
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

-- Note: users table is managed by Supabase Auth (auth.users)
-- RLS on auth.users is handled by Supabase internally

-- ============================================================================
-- SECTION 2: HELPER FUNCTIONS
-- ============================================================================

-- Check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if user owns the record (by user_id column)
CREATE OR REPLACE FUNCTION is_owner(user_id_col UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN auth.uid() = user_id_col;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- SECTION 3: PROFILES TABLE
-- ============================================================================

-- Students: Full access to own profile
CREATE POLICY "Users view own profile" ON profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Students: Create own profile (via trigger or signup flow)
CREATE POLICY "Users insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admins: Full access to all profiles
CREATE POLICY "Admins manage all profiles" ON profiles
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- ============================================================================
-- SECTION 4: ENROLLMENTS TABLE
-- ============================================================================

-- Students: View own enrollments
CREATE POLICY "Users view own enrollments" ON enrollments
  FOR SELECT USING (auth.uid() = user_id);

-- Students: Create own enrollments
CREATE POLICY "Users create own enrollments" ON enrollments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Students: Update own enrollments (progress, status)
CREATE POLICY "Users update own enrollments" ON enrollments
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Admins: Full access to all enrollments
CREATE POLICY "Admins manage all enrollments" ON enrollments
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- ============================================================================
-- SECTION 5: LESSON_PROGRESS TABLE
-- ============================================================================

-- Students: View own lesson progress (via enrollment ownership)
CREATE POLICY "Users view own lesson progress" ON lesson_progress
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM enrollments e
      WHERE e.id = lesson_progress.enrollment_id
      AND e.user_id = auth.uid()
    )
  );

-- Students: Update own lesson progress
CREATE POLICY "Users update own lesson progress" ON lesson_progress
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM enrollments e
      WHERE e.id = lesson_progress.enrollment_id
      AND e.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM enrollments e
      WHERE e.id = lesson_progress.enrollment_id
      AND e.user_id = auth.uid()
    )
  );

-- Students: Create progress records (when enrolling or first access)
CREATE POLICY "Users create own lesson progress" ON lesson_progress
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM enrollments e
      WHERE e.id = lesson_progress.enrollment_id
      AND e.user_id = auth.uid()
    )
  );

-- Admins: Full access
CREATE POLICY "Admins manage all lesson progress" ON lesson_progress
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- ============================================================================
-- SECTION 6: ASSESSMENT_ATTEMPTS TABLE
-- ============================================================================

-- Students: View own attempts
CREATE POLICY "Users view own assessment attempts" ON assessment_attempts
  FOR SELECT USING (auth.uid() = user_id);

-- Students: Create own attempts (start assessment)
CREATE POLICY "Users create own assessment attempts" ON assessment_attempts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Students: Update own attempts (submit answers, before grading)
CREATE POLICY "Users update own assessment attempts" ON assessment_attempts
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Admins: Full access (including grading)
CREATE POLICY "Admins manage all assessment attempts" ON assessment_attempts
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- ============================================================================
-- SECTION 7: CERTIFICATES TABLE
-- ============================================================================

-- Students: View own certificates
CREATE POLICY "Users view own certificates" ON certificates
  FOR SELECT USING (auth.uid() = user_id);

-- Public: Verify certificate by certificate_number (no auth required)
-- Application must explicitly filter by certificate_number
CREATE POLICY "Public verify certificate by number" ON certificates
  FOR SELECT USING (certificate_number IS NOT NULL);

-- Admins: Full access (issue, revoke, verify) - includes standard course certificates
CREATE POLICY "Admins manage all certificates" ON certificates
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- Admins: Manual certificate issuance without course enrollment
-- Requires issued_without_course = true and issued_by_id = current admin
CREATE POLICY "Admins issue certificates manually" ON certificates
  FOR INSERT WITH CHECK (
    is_admin() AND 
    issued_without_course = true AND
    issued_by_id = auth.uid()
  );

-- Admins: Update manually issued certificates
CREATE POLICY "Admins update manual certificates" ON certificates
  FOR UPDATE USING (
    is_admin() AND issued_without_course = true
  )
  WITH CHECK (
    is_admin() AND issued_without_course = true
  );

-- Note: Students cannot create/update certificates
-- Standard course-completion certificates are issued via service role (backend) which bypasses RLS

-- ============================================================================
-- SECTION 8: INTERNSHIPS TABLE
-- ============================================================================

-- Public: Read published internships
CREATE POLICY "Public read published internships" ON internships
  FOR SELECT USING (is_published = true);

-- Admins: Full access (create, update, publish, delete)
CREATE POLICY "Admins manage all internships" ON internships
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- Note: Students cannot create internships

-- ============================================================================
-- SECTION 9: INTERNSHIP_APPLICATIONS TABLE
-- ============================================================================

-- Students: View own applications
CREATE POLICY "Users view own applications" ON internship_applications
  FOR SELECT USING (auth.uid() = user_id);

-- Students: Create own applications
CREATE POLICY "Users create own applications" ON internship_applications
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Students: Update own applications (withdraw only, before review)
CREATE POLICY "Users withdraw own applications" ON internship_applications
  FOR UPDATE USING (
    auth.uid() = user_id 
    AND status IN ('SUBMITTED', 'UNDER_REVIEW')
  )
  WITH CHECK (
    auth.uid() = user_id 
    AND status IN ('SUBMITTED', 'UNDER_REVIEW', 'WITHDRAWN')
  );

-- Admins: Full access (review, update status, assign reviewer)
CREATE POLICY "Admins manage all applications" ON internship_applications
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- ============================================================================
-- SECTION 10: NOTIFICATIONS TABLE
-- ============================================================================

-- Students: View own notifications
CREATE POLICY "Users view own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

-- Students: Mark own notifications as read
CREATE POLICY "Users update own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- System/Backend: Create notifications (service role bypasses RLS)
-- This policy allows inserts when using service role key
CREATE POLICY "System creates notifications" ON notifications
  FOR INSERT WITH CHECK (true);

-- Admins: Full access (broadcast, manage)
CREATE POLICY "Admins manage all notifications" ON notifications
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- ============================================================================
-- SECTION 11: CONTENT TABLES (Admin-managed, Public read where published)
-- ============================================================================

-- CATEGORIES
CREATE POLICY "Public read categories" ON categories
  FOR SELECT USING (true);

CREATE POLICY "Admins manage categories" ON categories
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- COURSES
CREATE POLICY "Public read published courses" ON courses
  FOR SELECT USING (is_published = true);

CREATE POLICY "Admins manage all courses" ON courses
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- SECTIONS (visible if parent course is published)
CREATE POLICY "Public read sections of published courses" ON sections
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM courses c
      WHERE c.id = sections.course_id
      AND c.is_published = true
    )
  );

CREATE POLICY "Admins manage all sections" ON sections
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- LESSONS (visible if parent course published AND (is_free OR enrolled))
CREATE POLICY "Public read free lessons of published courses" ON lessons
  FOR SELECT USING (
    is_free = true
    AND EXISTS (
      SELECT 1 FROM sections s
      JOIN courses c ON c.id = s.course_id
      WHERE s.id = lessons.section_id
      AND c.is_published = true
    )
  );

-- Enrolled students can read all lessons in their enrolled courses
CREATE POLICY "Enrolled students read lessons" ON lessons
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM enrollments e
      JOIN sections s ON s.course_id = e.course_id
      WHERE e.user_id = auth.uid()
      AND e.status = 'ACTIVE'
      AND s.id = lessons.section_id
    )
  );

CREATE POLICY "Admins manage all lessons" ON lessons
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- ASSESSMENTS (visible if parent course published)
CREATE POLICY "Public read assessments of published courses" ON assessments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM courses c
      WHERE c.id = assessments.course_id
      AND c.is_published = true
    )
  );

CREATE POLICY "Admins manage all assessments" ON assessments
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- QUESTIONS (only visible via assessment policies, admin-only direct access)
CREATE POLICY "Admins manage all questions" ON questions
  FOR ALL USING (is_admin())
  WITH CHECK (is_admin());

-- ============================================================================
-- SECTION 12: POLICY TESTING QUERIES
-- ============================================================================

-- Run these as different roles to verify policies work correctly

-- Test 1: Student can see only own enrollments
-- SET ROLE authenticated; SET request.jwt.claims.sub = '<student-uuid>';
-- SELECT * FROM enrollments; -- Should return only student's enrollments

-- Test 2: Admin sees all enrollments
-- SET ROLE authenticated; SET request.jwt.claims.sub = '<admin-uuid>';
-- SELECT * FROM enrollments; -- Should return all enrollments

-- Test 3: Public can read published courses
-- SET ROLE anon;
-- SELECT * FROM courses; -- Should return only is_published = true

-- Test 4: Certificate verification by number (public)
-- SET ROLE anon;
-- SELECT * FROM certificates WHERE certificate_number = 'ERV-2026-ABC12345';

-- Test 5: Student cannot insert internship
-- SET ROLE authenticated; SET request.jwt.claims.sub = '<student-uuid>';
-- INSERT INTO internships ...; -- Should fail

-- Test 6: Student can apply to internship
-- SET ROLE authenticated; SET request.jwt.claims.sub = '<student-uuid>';
-- INSERT INTO internship_applications (user_id, internship_id, ...) VALUES (auth.uid(), '<internship-id>', ...);

-- ============================================================================
-- SECTION 13: GRANTS FOR SERVICE ROLE (Backend Operations)
-- ============================================================================

-- Service role (used by backend Server Actions with service key) bypasses RLS
-- No additional grants needed — service role has superuser-like access

-- For reference, these are the default Supabase roles:
-- anon: Anonymous/unauthenticated users (public policies)
-- authenticated: Logged-in users (user policies)
-- service_role: Backend services (bypasses all RLS)

-- ============================================================================
-- SECTION 14: POLICY CLEANUP (If re-running)
-- ============================================================================

-- To drop all policies on a table (use with caution):
-- DROP POLICY IF EXISTS "Users view own profile" ON profiles;
-- DROP POLICY IF EXISTS "Users update own profile" ON profiles;
-- DROP POLICY IF EXISTS "Users insert own profile" ON profiles;
-- DROP POLICY IF EXISTS "Admins manage all profiles" ON profiles;
-- ... repeat for all policies

-- To disable RLS on a table:
-- ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- SECTION 15: STORAGE BUCKETS — INTERNSHIP RESUMES
-- ============================================================================
-- 
-- Bucket: internship-resumes (Private)
-- Path convention: {userId}/{timestamp}-{random}.{ext}
-- File size limit: 5 MB (enforced at bucket level)
-- Allowed MIME types: application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document
-- 
-- Policies are applied to storage.objects table
-- ============================================================================
-- 
-- Enable RLS on storage.objects (already enabled by Supabase)
-- ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
-- 
-- ----------------------------------------------------------------------------
-- Helper: Check if user owns the storage object (by folder name = userId)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION storage_is_owner(object_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  -- object_name format: "bucket-name/userId/filename.ext"
  -- storage.foldername() returns array of path components
  -- [1] = bucket-name, [2] = userId, [3] = filename
  RETURN (storage.foldername(object_name))[2] = auth.uid()::text;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- 
-- ----------------------------------------------------------------------------
-- Students: Upload own resumes (INSERT)
-- Path must start with their userId/
-- ----------------------------------------------------------------------------
CREATE POLICY "Students upload own resumes" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'internship-resumes'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );
-- 
-- ----------------------------------------------------------------------------
-- Students: View own resumes (SELECT)
-- ----------------------------------------------------------------------------
CREATE POLICY "Students view own resumes" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'internship-resumes'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );
-- 
-- ----------------------------------------------------------------------------
-- Students: Delete own resumes (DELETE) — for re-upload
-- ----------------------------------------------------------------------------
CREATE POLICY "Students delete own resumes" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'internship-resumes'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );
-- 
-- ----------------------------------------------------------------------------
-- Admins: View all resumes (SELECT)
-- ----------------------------------------------------------------------------
CREATE POLICY "Admins view all resumes" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'internship-resumes'
    AND is_admin()
  );
-- 
-- ----------------------------------------------------------------------------
-- Service Role: Full access (ALL) — for system operations
-- Service role bypasses RLS by default, but explicit policy ensures clarity
-- ----------------------------------------------------------------------------
CREATE POLICY "Service role full access to resumes" ON storage.objects
  FOR ALL USING (
    bucket_id = 'internship-resumes'
    AND current_setting('role') = 'service_role'
  )
  WITH CHECK (
    bucket_id = 'internship-resumes'
    AND current_setting('role') = 'service_role'
  );
-- 
-- ============================================================================
-- SECTION 16: STORAGE POLICY TESTING QUERIES
-- ============================================================================
-- 
-- Test 1: Student uploads to own folder
-- SET ROLE authenticated; SET request.jwt.claims.sub = '<student-uuid>';
-- INSERT INTO storage.objects (bucket_id, name, owner, metadata) 
-- VALUES ('internship-resumes', '<student-uuid>/123-test.pdf', '<student-uuid>', '{}');
-- Should succeed
-- 
-- Test 2: Student cannot upload to another user's folder
-- SET ROLE authenticated; SET request.jwt.claims.sub = '<student-uuid>';
-- INSERT INTO storage.objects (bucket_id, name, owner, metadata) 
-- VALUES ('internship-resumes', '<other-uuid>/123-test.pdf', '<student-uuid>', '{}');
-- Should fail (policy violation)
-- 
-- Test 3: Student views own files
-- SET ROLE authenticated; SET request.jwt.claims.sub = '<student-uuid>';
-- SELECT * FROM storage.objects WHERE bucket_id = 'internship-resumes';
-- Should return only files in <student-uuid>/ folder
-- 
-- Test 4: Admin views all files
-- SET ROLE authenticated; SET request.jwt.claims.sub = '<admin-uuid>';
-- SELECT * FROM storage.objects WHERE bucket_id = 'internship-resumes';
-- Should return all files
-- 
-- Test 5: Student deletes own file
-- SET ROLE authenticated; SET request.jwt.claims.sub = '<student-uuid>';
-- DELETE FROM storage.objects WHERE bucket_id = 'internship-resumes' AND name = '<student-uuid>/123-test.pdf';
-- Should succeed
-- 
-- Test 6: Anonymous cannot access
-- SET ROLE anon;
-- SELECT * FROM storage.objects WHERE bucket_id = 'internship-resumes';
-- Should return zero rows
-- 
-- ============================================================================
-- END OF RLS POLICIES
-- ============================================================================