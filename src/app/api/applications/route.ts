import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { applicationQuerySchema } from '@/lib/validation'

// GET /api/applications - List current user's applications
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAuth()
    const searchParams = request.nextUrl.searchParams
    const query = applicationQuerySchema.parse({
      status: searchParams.get('status') || undefined,
      internshipId: searchParams.get('internshipId') || undefined,
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
    })

    const where: Record<string, unknown> = {
      userId: user.id,
    }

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
              companyLogo: true,
              location: true,
              type: true,
              deadline: true,
            },
          },
        },
        orderBy: { submittedAt: 'desc' },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
      }),
      prisma.internshipApplication.count({ where }),
    ])

    return NextResponse.json({
      applications: applications.map(app => ({
        id: app.id,
        internshipId: app.internshipId,
        status: app.status,
        coverLetter: app.coverLetter,
        resumeUrl: app.resumeUrl,
        customAnswers: app.customAnswers,
        submittedAt: app.submittedAt,
        reviewedAt: app.reviewedAt,
        internship: app.internship,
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