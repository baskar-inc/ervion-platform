'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AppError } from '@/lib/errors'

export async function signOut() {
  const supabase = createServerSupabaseClient()

  const { error } = await supabase.auth.signOut()

  if (error) {
    throw new AppError('SIGNOUT_FAILED', error.message, 400)
  }

  redirect('/')
}