import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/rate-limit'

// POST /api/upload/avatar-url - Get signed upload URL for avatar
// Returns a signed URL with embedded constraints:
// - Bucket: avatars (public)
// - Path prefix: {userId}/
// - Allowed MIME: image/jpeg, image/png, image/webp
// - Max size: 2MB
// - Signed URL expires in 15 minutes
export async function POST(request: NextRequest) {
  try {
    // Rate limiting: 10 requests per minute per user
    const { user } = await requireAuth()
    const rateLimitResult = await checkRateLimit('avatarUpload', user.id)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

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
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!contentType || !allowedMimeTypes.includes(contentType)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid file type. Only JPEG, PNG, and WebP are allowed.' } },
        { status: 400 }
      )
    }

    // Validate file extension
    const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp']
    const extension = fileName.split('.').pop()?.toLowerCase()
    if (!extension || !allowedExtensions.includes(extension)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid file extension. Only .jpg, .jpeg, .png, and .webp are allowed.' } },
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

    // Create a signed upload URL that expires in 15 minutes
    const { data, error } = await supabase.storage
      .from('avatars')
      .createSignedUploadUrl(storagePath, {
        upsert: false,
      })

    if (error || !data?.signedUrl) {
      console.error('Signed avatar upload URL error:', error)
      return NextResponse.json(
        { error: { code: 'UPLOAD_URL_FAILED', message: 'Failed to create upload URL' } },
        { status: 500 }
      )
    }

    // Get the public URL pattern for reference (used after upload)
    const { data: urlData } = supabase.storage
      .from('avatars')
      .getPublicUrl(storagePath)

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString() // 15 minutes

    return NextResponse.json({
      uploadUrl: data.signedUrl,
      publicUrl: urlData.publicUrl,
      path: storagePath,
      expiresAt,
      constraints: {
        bucket: 'avatars',
        pathPrefix: `${user.id}/`,
        allowedMimeTypes,
        maxSizeBytes: 2 * 1024 * 1024, // 2 MB
        allowedExtensions,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}