import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { applicationIdParamSchema, updateApplicationStatusSchema } from '@/lib/validation'
import { validateTransition, ApplicationStatus } from '@/lib/validation/status-transitions'
import { revalidatePath } from 'next/cache'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'

// PATCH /api/admin/applications/[id]/status - Update application status
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAdmin()
    const { id } = await params

    // P0 FINDING-001: Rate limiting - 10 req/min per admin
    const rateLimitResult = await checkRateLimit('updateApplicationStatus', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const idParsed = applicationIdParamSchema.safeParse({ id })
    if (!idParsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid application ID', details: idParsed.error.flatten() } },
        { status: 400 }
      )
    }

    const body = await request.json()
    const parsed = updateApplicationStatusSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const application = await prisma.internshipApplication.findUnique({
      where: { id: idParsed.data.id },
      include: {
        internship: {
          select: { id: true, title: true, companyName: true },
        },
        user: {
          select: { id: true, email: true },
        },
      },
    })

    if (!application) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Application not found' } },
        { status: 404 }
      )
    }

    // Validate status transition
    try {
      validateTransition(application.status, parsed.data.status, true)
    } catch (transitionError) {
      return NextResponse.json(
        { error: { code: 'INVALID_TRANSITION', message: transitionError instanceof Error ? transitionError.message : 'Invalid status transition' } },
        { status: 400 }
      )
    }

    // Update application status and create notification
    const updatedApplication = await prisma.$transaction(async (tx) => {
      const updated = await tx.internshipApplication.update({
        where: { id: idParsed.data.id },
        data: {
          status: parsed.data.status,
          reviewedAt: new Date(),
          reviewedBy: user.id,
        },
        include: {
          internship: {
            select: { id: true, title: true, companyName: true },
          },
        },
      })

      // P1 FINDING-005: Audit log for admin PII access (status change)
      await tx.notification.create({
        data: {
          userId: user.id, // Admin user ID for audit trail
          type: 'SYSTEM',
          title: 'Admin Action: Application Status Update',
          message: `Updated application ${application.id} status from ${application.status} to ${parsed.data.status}`,
          data: {
            action: 'STATUS_UPDATE',
            adminId: user.id,
            targetApplicationId: application.id,
            targetUserId: application.userId,
            newStatus: parsed.data.status,
            previousStatus: application.status,
            internshipId: application.internshipId,
            timestamp: new Date().toISOString(),
          },
        },
      })

      // Create notification for student
      await tx.notification.create({
        data: {
          userId: application.userId,
          type: 'APPLICATION_STATUS_CHANGED',
          title: 'Application Status Updated',
          message: getStatusMessage(parsed.data.status, application.internship.title, application.internship.companyName),
          data: {
            applicationId: application.id,
            internshipId: application.internshipId,
            newStatus: parsed.data.status,
            feedback: parsed.data.feedback || null,
          },
        },
      })

      return updated
    })

    revalidatePath('/admin/applications')
    revalidatePath(`/admin/applications/${id}`)
    revalidatePath('/dashboard/applications')

    return NextResponse.json({
      application: {
        id: updatedApplication.id,
        status: updatedApplication.status,
        reviewedAt: updatedApplication.reviewedAt,
        reviewedBy: updatedApplication.reviewedBy,
        internship: updatedApplication.internship,
      },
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