import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { applicationQuerySchema } from '@/lib/validation'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'

// GET /api/admin/applications - Review queue with filters (minimal PII)
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting for admin list endpoint (optional but recommended)
    const rateLimitResult = await checkRateLimit('bulkStatusUpdate', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const searchParams = request.nextUrl.searchParams
    const query = applicationQuerySchema.parse({
      status: searchParams.get('status') || undefined,
      internshipId: searchParams.get('internshipId') || undefined,
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
    })

    const where: Record<string, unknown> = {}

    if (query.status) where.status = query.status
    if (query.internshipId) where.internshipId = query.internshipId

    const [applications, total] = await Promise.all([
      prisma.internshipApplication.findMany({
        where,
        include: {
          internship: {
            select: {
              id: true,
              title: true,
              companyName: true,
            },
          },
          user: {
            select: {
              id: true,
              // P1 FINDING-005: Only return minimal user data in list view
              // email and profile are only returned in detail view
              profile: {
                select: {
                  fullName: true,
                },
              },
            },
          },
        },
        orderBy: { submittedAt: 'desc' },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
      }),
      prisma.internshipApplication.count({ where }),
    ])

    // P1 FINDING-005: Audit log for admin PII access (list view)
    // Log that admin accessed the application list
    await prisma.notification.create({
      data: {
        userId: user.id,
        type: 'SYSTEM',
        title: 'Admin Action: Application List Accessed',
        message: `Accessed application review queue (page ${query.page}, limit ${query.limit})`,
        data: {
          action: 'APPLICATION_LIST_ACCESS',
          adminId: user.id,
          page: query.page,
          limit: query.limit,
          filters: { status: query.status, internshipId: query.internshipId },
          timestamp: new Date().toISOString(),
        },
      },
    })

    return NextResponse.json({
      // P1 FINDING-005: Return minimal data for list view
      applications: applications.map(app => ({
        id: app.id,
        internshipId: app.internshipId,
        userId: app.userId,
        status: app.status,
        // Minimal fields only - no coverLetter, resumeUrl, customAnswers
        submittedAt: app.submittedAt,
        reviewedAt: app.reviewedAt,
        reviewedBy: app.reviewedBy,
        internship: app.internship,
        user: {
          id: app.user.id,
          fullName: app.user.profile?.fullName || 'Unknown',
        },
      })),
      total,
      page: query.page,
      limit: query.limit,
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}