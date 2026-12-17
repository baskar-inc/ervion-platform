import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { applicationIdParamSchema } from '@/lib/validation'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'

// GET /api/applications/[id] - Application detail with status history
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAuth()
    const { id } = await params

    const parsed = applicationIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid application ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const application = await prisma.internshipApplication.findUnique({
      where: { id: parsed.data.id },
      include: {
        internship: {
          select: {
            id: true,
            title: true,
            companyName: true,
            companyLogo: true,
            location: true,
            type: true,
            duration: true,
            stipend: true,
            description: true,
            requirements: true,
            deadline: true,
          },
        },
      },
    })

    if (!application) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Application not found' } },
        { status: 404 }
      )
    }

    // Users can only access their own applications
    if (application.userId !== user.id) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Access denied' } },
        { status: 403 }
      )
    }

    // Build status history timeline
    const timeline = [
      { status: 'SUBMITTED', timestamp: application.submittedAt, label: 'Application Submitted' },
    ]

    if (application.reviewedAt) {
      timeline.push({
        status: application.status,
        timestamp: application.reviewedAt,
        label: getStatusLabel(application.status),
      })
    }

    return NextResponse.json({
      application: {
        id: application.id,
        internshipId: application.internshipId,
        status: application.status,
        coverLetter: application.coverLetter,
        resumeUrl: application.resumeUrl,
        customAnswers: application.customAnswers,
        submittedAt: application.submittedAt,
        reviewedAt: application.reviewedAt,
        internship: application.internship,
        timeline: timeline.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// DELETE /api/applications/[id] - Withdraw application (only if SUBMITTED/UNDER_REVIEW)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAuth()
    const { id } = await params

    // P0 FINDING-001: Rate limiting - 10 req/min per user
    const rateLimitResult = await checkRateLimit('withdrawApplication', `user:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const parsed = applicationIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid application ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const application = await prisma.internshipApplication.findUnique({
      where: { id: parsed.data.id },
      include: { internship: { select: { title: true, companyName: true } } },
    })

    if (!application) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Application not found' } },
        { status: 404 }
      )
    }

    // Users can only withdraw their own applications
    if (application.userId !== user.id) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Access denied' } },
        { status: 403 }
      )
    }

    // Can only withdraw if SUBMITTED or UNDER_REVIEW
    if (!['SUBMITTED', 'UNDER_REVIEW'].includes(application.status)) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: `Cannot withdraw application with status: ${application.status}` } },
        { status: 403 }
      )
    }

    // Update status to WITHDRAWN and create notification
    await prisma.$transaction(async (tx) => {
      await tx.internshipApplication.update({
        where: { id: application.id },
        data: { status: 'WITHDRAWN' },
      })

      await tx.notification.create({
        data: {
          userId: user.id,
          type: 'APPLICATION_STATUS_CHANGED',
          title: 'Application Withdrawn',
          message: `You have withdrawn your application for "${application.internship.title}" at ${application.internship.companyName}.`,
          data: {
            applicationId: application.id,
            internshipId: application.internshipId,
            newStatus: 'WITHDRAWN',
          },
        },
      })
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    SUBMITTED: 'Application Submitted',
    UNDER_REVIEW: 'Under Review',
    SHORTLISTED: 'Shortlisted',
    INTERVIEW_SCHEDULED: 'Interview Scheduled',
    OFFERED: 'Offer Extended',
    REJECTED: 'Application Rejected',
    WITHDRAWN: 'Application Withdrawn',
  }
  return labels[status] || status
}