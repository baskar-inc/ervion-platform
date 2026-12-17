import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { updateProfileSchema } from '@/lib/validation'

// GET /api/users/me - Get current user profile
export async function GET() {
  try {
    const { user, profile } = await requireAuth()

    return NextResponse.json({
      user: {
        id: user.id,
        // Email removed for privacy - FIND-005
        profile: {
          fullName: profile.fullName,
          avatarUrl: profile.avatarUrl,
          bio: profile.bio,
          education: profile.education,
          skills: profile.skills,
          role: profile.role,
          timezone: profile.timezone,
        },
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// PATCH /api/users/me - Update current user profile
export async function PATCH(request: NextRequest) {
  try {
    const { user } = await requireAuth()
    const body = await request.json()
    
    const parsed = updateProfileSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const supabase = createServerSupabaseClient()
    
    const updateData: Record<string, unknown> = {}
    if (parsed.data.fullName !== undefined) updateData.fullName = parsed.data.fullName
    if (parsed.data.bio !== undefined) updateData.bio = parsed.data.bio
    if (parsed.data.education !== undefined) updateData.education = parsed.data.education
    if (parsed.data.skills !== undefined) updateData.skills = parsed.data.skills
    if (parsed.data.avatarUrl !== undefined) updateData.avatarUrl = parsed.data.avatarUrl || null
    if (parsed.data.timezone !== undefined) updateData.timezone = parsed.data.timezone

    // Use type assertion to bypass strict Supabase typing
    const { data: profile, error } = await (supabase
      .from('profiles') as any)
      .update(updateData)
      .eq('id', user.id)
      .select('id, user_id, full_name, avatar_url, bio, education, skills, role, timezone, created_at, updated_at')
      .single()

    if (error) {
      return NextResponse.json(
        { error: { code: 'UPDATE_FAILED', message: 'Failed to update profile' } },
        { status: 500 }
      )
    }

    return NextResponse.json({
      user: {
        id: user.id,
        // Email removed for privacy - FIND-005
        profile: {
          fullName: profile.full_name,
          avatarUrl: profile.avatar_url,
          bio: profile.bio,
          education: profile.education,
          skills: profile.skills,
          role: profile.role,
          timezone: profile.timezone,
        },
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}