'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { AppError, handleError } from '@/lib/errors'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { headers } from 'next/headers'

const signinSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(1, { message: 'Password is required' }),
  redirectTo: z.string().optional(),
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

export async function signIn(formData: FormData) {
  const supabase = createServerSupabaseClient()

  const parsed = signinSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    redirectTo: formData.get('redirectTo')?.toString() || '/dashboard',
  })

  if (!parsed.success) {
    return handleError(new AppError('VALIDATION_ERROR', 'Invalid credentials', 400))
  }

  // Rate limiting: 10 requests per 15 minutes per IP
  const headersList = headers()
  const ip = headersList.get('x-forwarded-for')?.split(',')[0]?.trim() || 
             headersList.get('x-real-ip') || 
             'unknown'
  const rateLimitResult = await checkRateLimit('signin', ip)
  if (rateLimitResult && !rateLimitResult.success) {
    return handleError(new AppError('RATE_LIMITED', 'Too many login attempts. Please try again later.', 429))
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error) {
    // Map Supabase error to user-friendly message
    const userMessage = mapSupabaseError(error.message)
    return handleError(new AppError('SIGNIN_FAILED', userMessage, 401))
  }

  redirect(parsed.data.redirectTo || '/dashboard')
}