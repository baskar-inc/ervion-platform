'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { z } from 'zod'
import { AppError, handleError } from '@/lib/errors'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { headers } from 'next/headers'

const requestResetSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
})

const updatePasswordSchema = z.object({
  password: z.string().min(8, { message: 'Password must be at least 8 characters' }),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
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

export async function requestPasswordReset(formData: FormData) {
  const supabase = createServerSupabaseClient()
  const parsed = requestResetSchema.safeParse({ email: formData.get('email') })

  if (!parsed.success) {
    return handleError(new AppError('VALIDATION_ERROR', 'Invalid email', 400))
  }

  // Rate limiting: 3 requests per hour per IP
  const headersList = headers()
  const ip = headersList.get('x-forwarded-for')?.split(',')[0]?.trim() || 
             headersList.get('x-real-ip') || 
             'unknown'
  const rateLimitResult = await checkRateLimit('resetPasswordRequest', ip)
  if (rateLimitResult && !rateLimitResult.success) {
    return handleError(new AppError('RATE_LIMITED', 'Too many password reset requests. Please try again later.', 429))
  }

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/update-password`,
  })

  if (error) {
    // Log actual error internally
    console.error('Password reset request error:', error.message)
    // Always return same generic message to prevent email enumeration
    return { success: true, message: 'If this email exists, a password reset link has been sent' }
  }

  return { success: true, message: 'If this email exists, a password reset link has been sent' }
}

export async function updatePassword(formData: FormData) {
  const supabase = createServerSupabaseClient()
  const parsed = updatePasswordSchema.safeParse({
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  })

  if (!parsed.success) {
    return handleError(new AppError('VALIDATION_ERROR', 'Passwords do not match', 400))
  }

  // Rate limiting: 5 requests per hour per IP
  const headersList = headers()
  const ip = headersList.get('x-forwarded-for')?.split(',')[0]?.trim() || 
             headersList.get('x-real-ip') || 
             'unknown'
  const rateLimitResult = await checkRateLimit('resetPasswordUpdate', ip)
  if (rateLimitResult && !rateLimitResult.success) {
    return handleError(new AppError('RATE_LIMITED', 'Too many password update attempts. Please try again later.', 429))
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })

  if (error) {
    // Map Supabase error to user-friendly message
    const userMessage = mapSupabaseError(error.message)
    return handleError(new AppError('PASSWORD_UPDATE_FAILED', userMessage, 400))
  }

  return { success: true }
}