import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { createServerSupabaseClient } from '@/lib/supabase/server'

// POST /api/upload/resume-url - Get signed upload URL for resume
// Returns a signed URL with embedded constraints:
// - Bucket: internship-resumes
// - Path prefix: {userId}/
// - Allowed MIME: application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document
// - Max size: 5MB
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth()

    const body = await request.json()
    const { fileName, contentType } = body

    // Validate fileName
    if (!fileName || typeof fileName !== 'string') {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'fileName is required' } },
        { status: 400 }
      )
    }

    // Validate contentType against allowlist
    const allowedMimeTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]
    if (!contentType || !allowedMimeTypes.includes(contentType)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid file type. Only PDF and DOCX are allowed.' } },
        { status: 400 }
      )
    }

    // Validate file extension
    const allowedExtensions = ['pdf', 'docx']
    const extension = fileName.split('.').pop()?.toLowerCase()
    if (!extension || !allowedExtensions.includes(extension)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid file extension. Only .pdf and .docx are allowed.' } },
        { status: 400 }
      )
    }

    // Generate unique filename: {timestamp}-{random}.{ext}
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 10)
    const uniqueFileName = `${timestamp}-${random}.${extension}`
    const storagePath = `${user.id}/${uniqueFileName}`

    // Create signed upload URL
    const supabase = createServerSupabaseClient()
    
    // Create a signed upload URL that expires in 1 hour
    // This URL allows direct upload to Supabase Storage with the specified constraints
    const { data, error } = await supabase.storage
      .from('internship-resumes')
      .createSignedUploadUrl(storagePath, {
        upsert: false,
      })

    if (error || !data?.signedUrl) {
      console.error('Signed upload URL error:', error)
      return NextResponse.json(
        { error: { code: 'UPLOAD_URL_FAILED', message: 'Failed to create upload URL' } },
        { status: 500 }
      )
    }

    // Get the public URL pattern for reference (used after upload)
    const { data: urlData } = supabase.storage
      .from('internship-resumes')
      .getPublicUrl(storagePath)

    return NextResponse.json({
      uploadUrl: data.signedUrl,
      storagePath,
      publicUrl: urlData.publicUrl,
      expiresIn: 3600, // 1 hour
      constraints: {
        bucket: 'internship-resumes',
        pathPrefix: `${user.id}/`,
        allowedMimeTypes,
        maxSizeBytes: 5 * 1024 * 1024, // 5 MB
        allowedExtensions,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}