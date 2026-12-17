import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { userIdParamSchema } from '@/lib/validation'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { createServerSupabaseClient } from '@/lib/supabase/server'

// POST /api/admin/users/[id]/impersonate - Generate impersonation token
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: adminUser } = await requireAdmin()

    // Rate limiting - stricter for impersonation
    const rateLimitResult = await checkRateLimit('adminUsers', `admin:${adminUser.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const { id } = await params
    const parsed = userIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid user ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Prevent admin from impersonating themselves
    if (parsed.data.id === adminUser.id) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Cannot impersonate yourself' } },
        { status: 403 }
      )
    }

    // Prevent admin from impersonating another admin
    const targetProfile = await prisma.profile.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, role: true, userId: true },
    })

    if (!targetProfile) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      )
    }

    if (targetProfile.role === 'ADMIN') {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Cannot impersonate another admin' } },
        { status: 403 }
      )
    }

    // Get client IP for audit log
    const forwarded = request.headers.get('x-forwarded-for')
    const ip = forwarded ? forwarded.split(',')[0].trim() : request.headers.get('x-real-ip') || 'unknown'

    // Create audit log entry
    await prisma.notification.create({
      data: {
        userId: adminUser.id,
        type: 'SYSTEM',
        title: 'Admin Action: User Impersonation Started',
        message: `Admin ${adminUser.email} started impersonation of user ${targetProfile.id}`,
        data: {
          action: 'USER_IMPERSONATION_START',
          adminId: adminUser.id,
          adminEmail: adminUser.email,
          targetUserId: targetProfile.id,
          ip,
          timestamp: new Date().toISOString(),
        },
      },
    })

    // Generate a short-lived impersonation token using Supabase Admin API
    // We'll create a magic link or use the admin API to generate a session
    const supabase = createServerSupabaseClient()
    
    // Use Supabase Admin API to generate a link for the target user
    // Note: This requires service role key in production
    // For now, we'll return the user ID and let the frontend handle the sign-in flow
    
    // Alternative: Generate a signed JWT token that can be exchanged for a session
    // This is a simplified implementation - in production, use Supabase's generateLink or similar
    
    const impersonationToken = generateImpersonationToken(adminUser.id, targetProfile.id)
    
    return NextResponse.json({
      impersonationToken,
      targetUser: {
        id: targetProfile.id,
        userId: targetProfile.userId,
      },
      expiresIn: 300, // 5 minutes
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// Simple token generation - in production, use proper JWT with signing
function generateImpersonationToken(adminId: string, targetUserId: string): string {
  const payload = {
    adminId,
    targetUserId,
    type: 'impersonation',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 300, // 5 minutes
  }
  
  // Base64 encode (not secure, just for transport)
  // In production, sign with a secret key
  return Buffer.from(JSON.stringify(payload)).toString('base64')
}