import { User as SupabaseUser, Session as SupabaseSession } from '@supabase/supabase-js'
import { Profile } from '@/types/database'

export type User = SupabaseUser
export type Session = SupabaseSession

export interface ProfileWithRole extends Profile {
  role: 'STUDENT' | 'ADMIN'
}

export interface AuthUser {
  user: User | null
  profile: ProfileWithRole | null
  session: Session | null
}

export interface AuthState {
  isLoading: boolean
  isAuthenticated: boolean
  user: User | null
  profile: ProfileWithRole | null
}

export type AuthActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string; details?: Record<string, unknown> }

export const AUTH_ROUTES = {
  login: '/login',
  signup: '/signup',
  callback: '/auth/callback',
  updatePassword: '/auth/update-password',
  dashboard: '/dashboard',
} as const

export const PROTECTED_ROUTES = [
  '/dashboard',
  '/courses',
  '/internships/apply',
] as const

export const ADMIN_ROUTES = [
  '/admin',
] as const