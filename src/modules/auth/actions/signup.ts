'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { AppError, handleError } from '@/lib/errors'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { headers } from 'next/headers'

const signupSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(8, { message: 'Password must be at least 8 characters' }),
  fullName: z.string().min(2, { message: 'Full name must be at least 2 characters' }).max(100),
})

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

export async function signUp(formData: FormData) {
  const supabase = createServerSupabaseClient()

  const parsed = signupSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    fullName: formData.get('fullName'),
  })

  if (!parsed.success) {
    return handleError(new AppError('VALIDATION_ERROR', 'Invalid input', 400, parsed.error.flatten()))
  }

  // Rate limiting: 5 requests per hour per IP
  const headersList = headers()
  const ip = headersList.get('x-forwarded-for')?.split(',')[0]?.trim() || 
             headersList.get('x-real-ip') || 
             'unknown'
  const rateLimitResult = await checkRateLimit('signup', ip)
  if (rateLimitResult && !rateLimitResult.success) {
    return handleError(new AppError('RATE_LIMITED', 'Too many signup attempts. Please try again later.', 429))
  }

  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    },
  })

  if (error) {
    // Log actual error internally for debugging
    console.error('Signup error:', error.message)
    // Always return same generic message to prevent account enumeration
    return {
      success: true,
      message: 'If this email exists, a confirmation link has been sent',
    }
  }

  redirect('/auth/callback?message=check-email')
}