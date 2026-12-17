import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { bulkUpdateStatusSchema } from '@/lib/validation'
import { validateTransition, ApplicationStatus } from '@/lib/validation/status-transitions'
import { revalidatePath } from 'next/cache'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'

// POST /api/admin/applications/bulk-status - Bulk status updates
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAdmin()

    // P0 FINDING-001: Rate limiting - 10 req/min per admin
    const rateLimitResult = await checkRateLimit('bulkStatusUpdate', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const body = await request.json()

    const parsed = bulkUpdateStatusSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Fetch all applications to validate transitions
    const applications = await prisma.internshipApplication.findMany({
      where: { id: { in: parsed.data.applicationIds } },
      include: {
        internship: {
          select: { id: true, title: true, companyName: true },
        },
        user: {
          select: { id: true, email: true },
        },
      },
    })

    if (applications.length !== parsed.data.applicationIds.length) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'One or more applications not found' } },
        { status: 404 }
      )
    }

    // Validate all transitions
    for (const app of applications) {
      try {
        validateTransition(app.status, parsed.data.status, true)
      } catch (transitionError) {
        return NextResponse.json(
          {
            error: {
              code: 'INVALID_TRANSITION',
              message: `Application ${app.id}: ${transitionError instanceof Error ? transitionError.message : 'Invalid status transition'}`,
            },
          },
          { status: 400 }
        )
      }
    }

    // Perform bulk update with notifications
    const updatedApplications = await prisma.$transaction(async (tx) => {
      // Update all applications
      await tx.internshipApplication.updateMany({
        where: { id: { in: parsed.data.applicationIds } },
        data: {
          status: parsed.data.status,
          reviewedAt: new Date(),
          reviewedBy: user.id,
        },
      })

      // P1 FINDING-005: Audit log for admin PII access (bulk status change)
      // Log each application status change as admin action
      await tx.notification.createMany({
        data: applications.map(app => ({
          userId: user.id, // Admin user ID for audit trail
          type: 'SYSTEM',
          title: 'Admin Action: Bulk Status Update',
          message: `Bulk updated application ${app.id} status to ${parsed.data.status}`,
          data: {
            action: 'BULK_STATUS_UPDATE',
            adminId: user.id,
            targetApplicationId: app.id,
            targetUserId: app.userId,
            newStatus: parsed.data.status,
            previousStatus: app.status,
            internshipId: app.internshipId,
            timestamp: new Date().toISOString(),
          },
        })),
      })

      // Create notifications for all affected students
      const notifications = applications.map(app => ({
        userId: app.userId,
        type: 'APPLICATION_STATUS_CHANGED' as const,
        title: 'Application Status Updated',
        message: getStatusMessage(parsed.data.status, app.internship.title, app.internship.companyName),
        data: {
          applicationId: app.id,
          internshipId: app.internshipId,
          newStatus: parsed.data.status,
          feedback: parsed.data.feedback || null,
        },
      }))

      await tx.notification.createMany({
        data: notifications,
      })

      // Return updated applications
      return tx.internshipApplication.findMany({
        where: { id: { in: parsed.data.applicationIds } },
        include: {
          internship: {
            select: { id: true, title: true, companyName: true },
          },
        },
      })
    })

    revalidatePath('/admin/applications')
    revalidatePath('/dashboard/applications')

    return NextResponse.json({
      applications: updatedApplications.map(app => ({
        id: app.id,
        status: app.status,
        reviewedAt: app.reviewedAt,
        reviewedBy: app.reviewedBy,
        internship: app.internship,
      })),
      updatedCount: updatedApplications.length,
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

function getStatusMessage(status: ApplicationStatus, title: string, company: string): string {
  const messages: Record<ApplicationStatus, string> = {
    SUBMITTED: `Your application for "${title}" at ${company} has been received.`,
    UNDER_REVIEW: `Your application for "${title}" at ${company} is now under review.`,
    SHORTLISTED: `Congratulations! You have been shortlisted for "${title}" at ${company}.`,
    INTERVIEW_SCHEDULED: `An interview has been scheduled for "${title}" at ${company}.`,
    OFFERED: `Congratulations! You have received an offer for "${title}" at ${company}.`,
    REJECTED: `Your application for "${title}" at ${company} was not selected.`,
    WITHDRAWN: `Your application for "${title}" at ${company} has been withdrawn.`,
  }
  return messages[status] || `Your application status for "${title}" at ${company} has been updated to ${status}.`
}