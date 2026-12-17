-- ERVION Platform - Initial Seed Data
-- Run after migrations: psql -f supabase/seed.sql
-- Or via Supabase Dashboard → SQL Editor

-- ============================================
-- COURSE CATEGORIES
-- ============================================

INSERT INTO course_categories (id, name, slug, description, icon, display_order) VALUES
  (gen_random_uuid(), 'Programming & Development', 'programming', 'Software development, web development, mobile apps', 'code', 1),
  (gen_random_uuid(), 'Data Science & AI', 'data-science', 'Machine learning, data analysis, artificial intelligence', 'brain', 2),
  (gen_random_uuid(), 'Design & Creative', 'design', 'UI/UX design, graphic design, video editing', 'palette', 3),
  (gen_random_uuid(), 'Business & Marketing', 'business', 'Digital marketing, entrepreneurship, business strategy', 'briefcase', 4),
  (gen_random_uuid(), 'Cloud & DevOps', 'cloud-devops', 'Cloud computing, CI/CD, infrastructure automation', 'cloud', 5),
  (gen_random_uuid(), 'Cybersecurity', 'cybersecurity', 'Network security, ethical hacking, compliance', 'shield', 6),
  (gen_random_uuid(), 'Product Management', 'product-management', 'Product strategy, agile, user research', 'package', 7),
  (gen_random_uuid(), 'Soft Skills', 'soft-skills', 'Communication, leadership, career development', 'users', 8)
ON CONFLICT (slug) DO NOTHING;

-- ============================================
-- INTERNSHIP CATEGORIES
-- ============================================

INSERT INTO internship_categories (id, name, slug, description, display_order) VALUES
  (gen_random_uuid(), 'Software Engineering', 'software-engineering', 'Frontend, backend, full-stack, mobile development', 1),
  (gen_random_uuid(), 'Data Science', 'data-science', 'Machine learning, analytics, data engineering', 2),
  (gen_random_uuid(), 'DevOps & Cloud', 'devops-cloud', 'Infrastructure, CI/CD, cloud platforms', 3),
  (gen_random_uuid(), 'Product Design', 'product-design', 'UI/UX, user research, design systems', 4),
  (gen_random_uuid(), 'Product Management', 'product-management', 'Product strategy, roadmap, analytics', 5),
  (gen_random_uuid(), 'Cybersecurity', 'cybersecurity', 'Security analysis, penetration testing, compliance', 6),
  (gen_random_uuid(), 'QA & Testing', 'qa-testing', 'Automation, manual testing, test strategy', 7),
  (gen_random_uuid(), 'Technical Writing', 'technical-writing', 'Documentation, API docs, developer content', 8)
ON CONFLICT (slug) DO NOTHING;

-- ============================================
-- SKILLS TAXONOMY
-- ============================================

INSERT INTO skills (id, name, category, proficiency_levels) VALUES
  -- Programming Languages
  (gen_random_uuid(), 'JavaScript', 'language', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'TypeScript', 'language', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Python', 'language', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Java', 'language', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Go', 'language', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Rust', 'language', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'C++', 'language', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'C#', 'language', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  
  -- Frontend
  (gen_random_uuid(), 'React', 'frontend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Next.js', 'frontend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Vue.js', 'frontend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Svelte', 'frontend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Tailwind CSS', 'frontend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'HTML/CSS', 'frontend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  
  -- Backend
  (gen_random_uuid(), 'Node.js', 'backend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Express.js', 'backend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'FastAPI', 'backend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Django', 'backend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Spring Boot', 'backend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'PostgreSQL', 'backend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'MongoDB', 'backend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Redis', 'backend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'GraphQL', 'backend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'REST APIs', 'backend', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  
  -- Cloud & DevOps
  (gen_random_uuid(), 'AWS', 'cloud', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Google Cloud', 'cloud', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Azure', 'cloud', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Docker', 'cloud', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Kubernetes', 'cloud', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Terraform', 'cloud', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'GitHub Actions', 'cloud', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'GitLab CI', 'cloud', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Linux', 'cloud', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  
  -- Data Science
  (gen_random_uuid(), 'Pandas', 'data', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'NumPy', 'data', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Scikit-learn', 'data', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'TensorFlow', 'data', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'PyTorch', 'data', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'SQL', 'data', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Tableau', 'data', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Power BI', 'data', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  
  -- Design
  (gen_random_uuid(), 'Figma', 'design', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Adobe XD', 'design', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Sketch', 'design', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'User Research', 'design', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Prototyping', 'design', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Design Systems', 'design', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  
  -- Soft Skills
  (gen_random_uuid(), 'Communication', 'soft', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Teamwork', 'soft', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Problem Solving', 'soft', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Time Management', 'soft', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Agile/Scrum', 'soft', '["Beginner", "Intermediate", "Advanced", "Expert"]'),
  (gen_random_uuid(), 'Technical Writing', 'soft', '["Beginner", "Intermediate", "Advanced", "Expert"]')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- CERTIFICATE TEMPLATES
-- ============================================

INSERT INTO certificate_templates (id, name, description, html_template, css_template, fields, is_active) VALUES
  (
    gen_random_uuid(),
    'Course Completion',
    'Standard certificate for course completion',
    '<div class="certificate">
      <div class="border"></div>
      <h1>Certificate of Completion</h1>
      <p class="presented-to">Presented to</p>
      <h2>{{student_name}}</h2>
      <p>for successfully completing</p>
      <h3>{{course_title}}</h3>
      <p class="date">Completed on {{completion_date}}</p>
      <div class="signatures">
        <div><p>{{instructor_name}}</p><span>Instructor</span></div>
        <div><p>ERVION Platform</p><span>Authorized Signature</span></div>
      </div>
      <div class="certificate-id">Certificate ID: {{certificate_number}}</div>
    </div>',
    '.certificate { border: 2px solid #1e3a8a; border-radius: 12px; padding: 40px; text-align: center; font-family: "Georgia", serif; max-width: 800px; margin: 0 auto; position: relative; } .border { position: absolute; top: 10px; left: 10px; right: 10px; bottom: 10px; border: 1px solid #3b82f6; border-radius: 8px; } h1 { color: #1e3a8a; font-size: 36px; margin: 20px 0; } .presented-to { color: #64748b; font-size: 18px; } h2 { color: #0f172a; font-size: 42px; margin: 10px 0; text-transform: capitalize; } h3 { color: #1e3a8a; font-size: 28px; margin: 10px 0; font-weight: 500; } .date { color: #64748b; font-size: 16px; margin-top: 30px; } .signatures { display: flex; justify-content: space-around; margin-top: 60px; } .signatures div { text-align: center; } .signatures p { margin: 0; font-size: 16px; } .signatures span { color: #64748b; font-size: 12px; } .certificate-id { margin-top: 40px; font-size: 12px; color: #94a3b8; font-family: monospace; }',
    '{}',
    true
  ),
  (
    gen_random_uuid(),
    'Assessment Achievement',
    'Certificate for passing an assessment with distinction',
    '<div class="certificate">
      <div class="border"></div>
      <h1>Certificate of Achievement</h1>
      <p class="presented-to">Awarded to</p>
      <h2>{{student_name}}</h2>
      <p>for achieving <strong>{{score}}%</strong> in</p>
      <h3>{{assessment_title}}</h3>
      <p class="date">Completed on {{completion_date}}</p>
      <div class="badge">{{grade}}</div>
      <div class="signatures">
        <div><p>{{instructor_name}}</p><span>Evaluator</span></div>
      </div>
      <div class="certificate-id">Certificate ID: {{certificate_number}}</div>
    </div>',
    '.certificate { border: 2px solid #166534; border-radius: 12px; padding: 40px; text-align: center; font-family: "Georgia", serif; max-width: 800px; margin: 0 auto; position: relative; } .border { position: absolute; top: 10px; left: 10px; right: 10px; bottom: 10px; border: 1px solid #22c55e; border-radius: 8px; } h1 { color: #166534; font-size: 36px; margin: 20px 0; } .badge { display: inline-block; background: #166534; color: white; padding: 8px 24px; border-radius: 20px; font-size: 18px; font-weight: bold; margin: 20px 0; }',
    '{}',
    true
  ),
  (
    gen_random_uuid(),
    'Internship Completion',
    'Certificate for completing an internship program',
    '<div class="certificate">
      <div class="border"></div>
      <h1>Internship Completion Certificate</h1>
      <p class="presented-to">This certifies that</p>
      <h2>{{student_name}}</h2>
      <p>has successfully completed the internship</p>
      <h3>{{internship_title}}</h3>
      <p>at <strong>{{company_name}}</strong></p>
      <p class="duration">{{start_date}} - {{end_date}}</p>
      <p class="date">Issued on {{issue_date}}</p>
      <div class="signatures">
        <div><p>{{supervisor_name}}</p><span>Supervisor</span></div>
        <div><p>{{hr_name}}</p><span>HR Representative</span></div>
      </div>
      <div class="certificate-id">Certificate ID: {{certificate_number}}</div>
    </div>',
    '.certificate { border: 2px solid #92400e; border-radius: 12px; padding: 40px; text-align: center; font-family: "Georgia", serif; max-width: 800px; margin: 0 auto; position: relative; } .border { position: absolute; top: 10px; left: 10px; right: 10px; bottom: 10px; border: 1px solid #f59e0b; border-radius: 8px; } h1 { color: #92400e; font-size: 36px; margin: 20px 0; } .duration { color: #92400e; font-size: 16px; margin: 10px 0; }',
    '{}',
    true
  )
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- DEFAULT ADMIN USER (Optional - for initial setup)
-- ============================================
-- This creates a profile entry. The auth user must be created separately via Supabase Auth.
-- INSERT INTO profiles (id, email, full_name, role, avatar_url) VALUES
--   ('00000000-0000-0000-0000-000000000001', 'admin@ervion.tech', 'System Administrator', 'ADMIN', null)
-- ON CONFLICT (id) DO NOTHING;

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Run these to verify seed data:
-- SELECT * FROM course_categories ORDER BY display_order;
-- SELECT * FROM internship_categories ORDER BY display_order;
-- SELECT category, count(*) FROM skills GROUP BY category ORDER BY category;
-- SELECT * FROM certificate_templates WHERE is_active = true;