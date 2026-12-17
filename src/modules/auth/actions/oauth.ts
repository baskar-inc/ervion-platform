'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AppError } from '@/lib/errors'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { headers } from 'next/headers'

// Map Supabase errors to user-friendly messages
const mapSupabaseError = (error: string): string => {
  const errorMap: Record<string, string> = {
    'User already registered': 'If this email exists, a confirmation link has been sent',
    'Invalid email': 'Please enter a valid email address',
    'Password should be at least 6 characters': 'Password must be at least 8 characters',
    'Invalid login credentials': 'Invalid email or password',
    'Email not confirmed': 'Please confirm your email before signing in',
  }
  return errorMap[error] || 'An error occurred. Please try again.'
}

export async function signInWithOAuth(provider: 'google' | 'github') {
  // Rate limiting: 20 requests per hour per IP
  const headersList = headers()
  const ip = headersList.get('x-forwarded-for')?.split(',')[0]?.trim() || 
             headersList.get('x-real-ip') || 
             'unknown'
  const rateLimitResult = await checkRateLimit('oauth', ip)
  if (rateLimitResult && !rateLimitResult.success) {
    throw new AppError('RATE_LIMITED', 'Too many OAuth attempts. Please try again later.', 429)
  }

  const supabase = createServerSupabaseClient()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
      scopes: provider === 'google' ? 'email profile' : 'read:user user:email',
    },
  })

  if (error) {
    // Map Supabase error to user-friendly message
    const userMessage = mapSupabaseError(error.message)
    throw new AppError('OAUTH_FAILED', userMessage, 400)
  }

  if (data.url) {
    redirect(data.url)
  }
}