import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'

// GET /api/users/[id] - Get any user (admin only)
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = await params

    const supabase = createServerSupabaseClient()
    
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, user_id, full_name, avatar_url, bio, education, skills, role, timezone, created_at, updated_at')
      .eq('id', id)
      .single<{ id: string; user_id: string; full_name: string; avatar_url: string | null; bio: string | null; education: string | null; skills: string[]; role: 'STUDENT' | 'ADMIN'; timezone: string; created_at: string; updated_at: string }>()

    if (error || !profile) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      )
    }

    // Get user email from auth.users
    const { data: { user: authUser } } = await supabase.auth.admin.getUserById(id)

    return NextResponse.json({
      user: {
        id: profile.id,
        email: authUser?.email,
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