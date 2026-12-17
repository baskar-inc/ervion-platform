import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'
  const message = searchParams.get('message')

  if (code) {
    const supabase = createServerSupabaseClient()
    await supabase.auth.exchangeCodeForSession(code)
  }

  const redirectUrl = new URL(next, request.url)
  if (message) {
    redirectUrl.searchParams.set('message', message)
  }

  return NextResponse.redirect(redirectUrl)
}