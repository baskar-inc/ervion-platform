'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { AppError } from '@/lib/errors'
import { ProfileWithRole } from '@/types/auth'

type ProfileRow = {
  id: string
  user_id: string
  full_name: string
  avatar_url: string | null
  bio: string | null
  education: string | null
  skills: string[]
  role: 'STUDENT' | 'ADMIN'
  timezone: string
  created_at: string
  updated_at: string
}

export async function requireAdmin(): Promise<{ user: { id: string; email: string }; profile: ProfileWithRole }> {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    throw new AppError('UNAUTHENTICATED', 'Sign in required', 401)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, user_id, full_name, avatar_url, bio, education, skills, role, timezone, created_at, updated_at')
    .eq('id', user.id)
    .single<ProfileRow>()

  if (!profile || profile.role !== 'ADMIN') {
    throw new AppError('FORBIDDEN', 'Admin access required', 403)
  }

  return {
    user: { id: user.id, email: user.email! },
    profile: profile as unknown as ProfileWithRole,
  }
}

export async function requireAuth(): Promise<{ user: { id: string; email: string }; profile: ProfileWithRole }> {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    throw new AppError('UNAUTHENTICATED', 'Sign in required', 401)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, user_id, full_name, avatar_url, bio, education, skills, role, timezone, created_at, updated_at')
    .eq('id', user.id)
    .single<ProfileRow>()

  if (!profile) {
    throw new AppError('NOT_FOUND', 'Profile not found', 404)
  }

  return {
    user: { id: user.id, email: user.email! },
    profile: profile as unknown as ProfileWithRole,
  }
}

export async function getCurrentUser(): Promise<{ user: { id: string; email: string } | null; profile: ProfileWithRole | null }> {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { user: null, profile: null }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, user_id, full_name, avatar_url, bio, education, skills, role, timezone, created_at, updated_at')
    .eq('id', user.id)
    .single<ProfileRow>()

  return {
    user: { id: user.id, email: user.email! },
    profile: profile as unknown as ProfileWithRole | null,
  }
}