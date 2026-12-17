import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'

// DELETE /api/upload/avatar - Remove avatar
// Deletes from Supabase Storage
// Sets profile avatarUrl to null
export async function DELETE() {
  try {
    const { user } = await requireAuth()
    
    // Rate limiting: 5 requests per minute per user
    const rateLimitResult = await checkRateLimit('avatarDelete', user.id)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const supabase = createServerSupabaseClient()

    // List user's avatar files
    const { data: files, error: listError } = await supabase.storage
      .from('avatars')
      .list(user.id, { limit: 100 })

    if (listError) {
      console.error('Storage list error:', listError)
      return NextResponse.json(
        { error: { code: 'LIST_FAILED', message: 'Failed to list avatar files' } },
        { status: 500 }
      )
    }

    // Delete all avatar files for this user
    if (files && files.length > 0) {
      const pathsToDelete = files.map(file => `${user.id}/${file.name}`)
      const { error: deleteError } = await supabase.storage
        .from('avatars')
        .remove(pathsToDelete)

      if (deleteError) {
        console.error('Storage delete error:', deleteError)
        return NextResponse.json(
          { error: { code: 'DELETE_FAILED', message: 'Failed to delete avatar from storage' } },
          { status: 500 }
        )
      }
    }

    // Update profile to remove avatar URL
    const { data: profile, error: profileError } = await (supabase
      .from('profiles') as any)
      .update({ avatarUrl: null })
      .eq('id', user.id)
      .select('id, user_id, full_name, avatar_url, bio, education, skills, role, timezone, created_at, updated_at')
      .single()

    if (profileError || !profile) {
      console.error('Profile update error:', profileError)
      return NextResponse.json(
        { error: { code: 'PROFILE_UPDATE_FAILED', message: 'Failed to update profile after avatar deletion' } },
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