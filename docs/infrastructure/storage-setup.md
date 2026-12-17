# Supabase Storage Setup — Internship Resumes

This guide covers creating and configuring the `internship-resumes` storage bucket for student resume uploads.

---

## 1. Bucket Configuration

### Bucket Details

| Property | Value |
|----------|-------|
| **Bucket Name** | `internship-resumes` |
| **Public Access** | No (Private) |
| **File Size Limit** | 5 MB (5,242,880 bytes) |
| **Allowed MIME Types** | `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` (DOCX) |

### Create Bucket via Supabase Dashboard

1. Navigate to **Storage** in Supabase Dashboard
2. Click **Create a new bucket**
3. Configure:
   - **Name**: `internship-resumes`
   - **Public bucket**: **Unchecked** (Private)
   - **File size limit**: `5242880` (5 MB)
   - **Allowed MIME types**: `application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document`
4. Click **Save**

### Create Bucket via Supabase CLI (Alternative)

```bash
# Link to your project first
supabase link --project-ref <your-project-ref>

# Create bucket with configuration
supabase storage create internship-resumes \
  --public=false \
  --file-size-limit=5242880 \
  --allowed-mime-types="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
```

---

## 2. RLS Policies

Storage policies are applied to the `storage.objects` table. See `docs/database/rls-policies.sql` (Section 15) for the complete SQL.

### Policy Summary

| Policy | Target | Operation | Condition |
|--------|--------|-----------|-----------|
| Students upload own resumes | `storage.objects` | INSERT | `bucket_id = 'internship-resumes' AND (storage.foldername(name))[1] = auth.uid()::text` |
| Students view own resumes | `storage.objects` | SELECT | `bucket_id = 'internship-resumes' AND (storage.foldername(name))[1] = auth.uid()::text` |
| Students delete own resumes | `storage.objects` | DELETE | `bucket_id = 'internship-resumes' AND (storage.foldername(name))[1] = auth.uid()::text` |
| Admins view all resumes | `storage.objects` | SELECT | `bucket_id = 'internship-resumes' AND is_admin()` |
| Service role full access | `storage.objects` | ALL | `bucket_id = 'internship-resumes'` |

### Apply Policies

**Option A: Supabase Dashboard**
1. Go to **Storage** → `internship-resumes` bucket
2. Click **Policies** tab
3. Add each policy using the SQL from `docs/database/rls-policies.sql`

**Option B: SQL Editor**
1. Go to **SQL Editor** in Supabase Dashboard
2. Run the storage policies section from `docs/database/rls-policies.sql`

**Option C: Supabase CLI (Migration)**
```bash
# Create migration file
supabase migration new add_storage_policies_internship_resumes

# Edit the generated file in supabase/migrations/ with the storage policies
# Then push
supabase db push
```

---

## 3. File Path Convention

All uploaded resumes follow this path structure:

```
{userId}/{timestamp}-{random}.{ext}
```

Examples:
- `a1b2c3d4-e5f6-7890-abcd-ef1234567890/1703123456789-abc123.pdf`
- `a1b2c3d4-e5f6-7890-abcd-ef1234567890/1703123456790-xyz789.docx`

This ensures:
- Users can only access their own folder (enforced by RLS)
- Unique filenames prevent collisions
- Easy cleanup by user ID

---

## 4. Client-Side Upload Helper

Location: `src/lib/storage.ts`

### Usage

```typescript
import { uploadResume } from '@/lib/storage'

// In a React component or form handler
const handleUpload = async (file: File, userId: string) => {
  try {
    const url = await uploadResume(file, userId)
    console.log('Resume uploaded:', url)
    // Use url in application submission
  } catch (error) {
    console.error('Upload failed:', error.message)
    // Show user-friendly error
  }
}
```

### Validation (Client + Server)

| Check | Limit | Error Message |
|-------|-------|---------------|
| File type | PDF or DOCX only | "Only PDF and DOCX files are allowed" |
| File size | ≤ 5 MB | "File size must not exceed 5 MB" |
| Filename | Auto-generated | N/A |

---

## 5. Environment Variables

No additional environment variables are required beyond the standard Supabase configuration:

```env
# Already configured in .env.example
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

The upload helper uses the browser Supabase client which reads from `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

---

## 6. Testing Procedure

### Manual Test (Browser)

1. Start development server: `pnpm run dev`
2. Navigate to an internship application page
3. Attempt to upload:
   - ✅ Valid PDF (< 5 MB) → Success
   - ✅ Valid DOCX (< 5 MB) → Success
   - ❌ PDF > 5 MB → "File size must not exceed 5 MB"
   - ❌ DOC > 5 MB → "File size must not exceed 5 MB"
   - ❌ Image file (JPG/PNG) → "Only PDF and DOCX files are allowed"
   - ❌ Text file (TXT) → "Only PDF and DOCX files are allowed"
4. Verify uploaded file appears in Supabase Dashboard → Storage → `internship-resumes` → `{userId}/`
5. Verify application submission stores the returned URL in `resumeUrl` field

### Automated Test (Vitest)

```typescript
// src/lib/storage.test.ts
import { describe, it, expect, vi } from 'vitest'
import { uploadResume } from '@/lib/storage'

// Mock Supabase client
vi.mock('@/lib/supabase/browser', () => ({
  createBrowserSupabaseClient: () => ({
    storage: {
      from: () => ({
        upload: vi.fn().mockResolvedValue({ data: { path: 'user123/123-test.pdf' }, error: null }),
        getPublicUrl: () => ({ data: { publicUrl: 'https://example.supabase.co/storage/v1/object/public/internship-resumes/user123/123-test.pdf' } }),
      }),
    },
  }),
}))

describe('uploadResume', () => {
  it('uploads valid PDF', async () => {
    const file = new File(['content'], 'resume.pdf', { type: 'application/pdf' })
    const url = await uploadResume(file, 'user123')
    expect(url).toContain('user123/')
    expect(url).toContain('.pdf')
  })

  it('rejects invalid file type', async () => {
    const file = new File(['content'], 'resume.jpg', { type: 'image/jpeg' })
    await expect(uploadResume(file, 'user123')).rejects.toThrow('Only PDF and DOCX files are allowed')
  })

  it('rejects oversized file', async () => {
    const largeFile = new File([new ArrayBuffer(6 * 1024 * 1024)], 'resume.pdf', { type: 'application/pdf' })
    await expect(uploadResume(largeFile, 'user123')).rejects.toThrow('File size must not exceed 5 MB')
  })
})
```

Run tests: `pnpm test`

---

## 7. Integration with Internship Application

The upload helper returns a public URL that should be included in the application submission:

```typescript
// Frontend flow
const resumeUrl = await uploadResume(selectedFile, user.id)

const response = await fetch(`/api/internships/${internshipId}/apply`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    coverLetter: '...',
    resumeUrl,  // Include the storage URL
    customAnswers: {},
  }),
})
```

The backend validates `resumeUrl` as a valid URL (see `submitApplicationSchema` in `src/lib/validation/application.ts`).

---

## 8. Free Tier Limits (Supabase Storage)

| Resource | Free Tier Limit | Notes |
|----------|-----------------|-------|
| Total storage | 1 GB | Shared across all buckets |
| Bandwidth (egress) | 2 GB/month | Resume downloads by admins |
| File uploads | Unlimited (within storage) | 5 MB per file limit enforced |

**Monitoring**: Check usage in Supabase Dashboard → Storage → Usage

**Upgrade Path**: Pro plan ($25/month) provides 100 GB storage, 50 GB bandwidth

---

## 9. Backup & Recovery

- **Supabase manages** automatic backups of storage metadata
- **File content** is stored in S3-compatible backend (managed by Supabase)
- **Point-in-time recovery**: Not available for storage objects on free tier
- **Manual backup**: Use `supabase storage cp` or S3 CLI to export critical files

```bash
# Export all resumes (requires service role)
supabase storage cp -r internship-resumes ./backup/resumes --recursive
```

---

## 10. Troubleshooting

### "Bucket not found"
- Verify bucket name is exactly `internship-resumes` (case-sensitive)
- Check project has Storage enabled

### "Upload failed: new row violates row-level security policy"
- RLS policies not applied correctly
- Verify user is authenticated (`auth.uid()` returns value)
- Check policy conditions match file path structure

### "File size exceeds limit"
- Supabase Dashboard bucket setting: 5242880 bytes
- Client-side validation: 5 * 1024 * 1024 bytes
- Both must match

### "Mime type not allowed"
- Bucket allowed types: `application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document`
- Browser may send slightly different MIME for DOCX; verify in Network tab

### "Public URL returns 403"
- Bucket is private (correct)
- Use signed URLs for temporary access if needed
- Admins access via service role (bypasses RLS)

---

## 11. Security Checklist

- [ ] Bucket is **private** (not public)
- [ ] RLS policies enforce user isolation
- [ ] File size limited to 5 MB (both bucket and client)
- [ ] MIME types restricted to PDF/DOCX only
- [ ] Filenames are randomized (no user-controlled paths)
- [ ] Service role used only for backend/admin operations
- [ ] No sensitive data in filenames or paths

---

## 12. Related Files

| File | Purpose |
|------|---------|
| `docs/database/rls-policies.sql` | Storage RLS policies (Section 15) |
| `src/lib/storage.ts` | Client upload helper |
| `src/lib/validation/application.ts` | Resume URL validation schema |
| `src/app/api/internships/[id]/apply/route.ts` | Application submission endpoint |
| `.env.example` | Environment variable template |

---

*Last updated: 2026-12-17*
*Owner: DevOps Engineer*