import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, user_id, full_name, avatar_url, bio, education, skills, role, timezone, created_at, updated_at')
    .eq('id', user.id)
    .single()

  return NextResponse.json({
    user: { id: user.id }, // Email removed for privacy - FIND-005
    profile,
  })
}