import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'

// POST /api/upload/avatar-finalize - Confirm avatar upload and update profile
// Input: { path, userId }
// Verifies file exists in Supabase at path
// Updates user profile avatarUrl with public URL
// Returns updated profile
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth()
    
    // Rate limiting: 10 requests per minute per user
    const rateLimitResult = await checkRateLimit('avatarUpload', user.id)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const body = await request.json()
    const { path } = body

    // Validate path
    if (!path || typeof path !== 'string') {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Storage path is required' } },
        { status: 400 }
      )
    }

    // Security: Validate path ownership (prevent path traversal)
    if (!path.startsWith(`${user.id}/`)) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Invalid path: cannot access other users\' files' } },
        { status: 403 }
      )
    }

    const supabase = createServerSupabaseClient()

    // Verify file exists in storage
    const { data: fileData, error: fileError } = await supabase.storage
      .from('avatars')
      .list(user.id, {
        limit: 100,
        offset: 0,
        sortBy: { column: 'name', order: 'desc' },
      })

    if (fileError) {
      console.error('Storage list error:', fileError)
      return NextResponse.json(
        { error: { code: 'FILE_VERIFICATION_FAILED', message: 'Failed to verify uploaded file' } },
        { status: 500 }
      )
    }

    // Check if the specific file exists
    const fileName = path.split('/').pop()
    const fileExists = fileData?.some(file => file.name === fileName)

    if (!fileExists) {
      return NextResponse.json(
        { error: { code: 'FILE_NOT_FOUND', message: 'Uploaded file not found. Please upload again.' } },
        { status: 404 }
      )
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('avatars')
      .getPublicUrl(path)

    const publicUrl = urlData.publicUrl

    // Update profile with avatar URL
    const { data: profile, error: profileError } = await (supabase
      .from('profiles') as any)
      .update({ avatarUrl: publicUrl })
      .eq('id', user.id)
      .select('id, user_id, full_name, avatar_url, bio, education, skills, role, timezone, created_at, updated_at')
      .single()

    if (profileError || !profile) {
      console.error('Profile update error:', profileError)
      return NextResponse.json(
        { error: { code: 'PROFILE_UPDATE_FAILED', message: 'Failed to update profile with avatar' } },
        { status: 500 }
      )
    }

    return NextResponse.json({
      profile: {
        id: profile.id,
        userId: profile.user_id,
        fullName: profile.full_name,
        avatarUrl: profile.avatar_url,
        bio: profile.bio,
        education: profile.education,
        skills: profile.skills,
        role: profile.role,
        timezone: profile.timezone,
        createdAt: profile.created_at,
        updatedAt: profile.updated_at,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}