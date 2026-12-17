import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { applicationIdParamSchema } from '@/lib/validation'

// GET /api/admin/applications/[id] - Full application detail for review (full PII)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAdmin()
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
        user: {
          select: {
            id: true,
            email: true,
            profile: {
              select: {
                fullName: true,
                avatarUrl: true,
                bio: true,
                education: true,
                skills: true,
              },
            },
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

    // P1 FINDING-005: Audit log for admin PII access (detail view)
    await prisma.notification.create({
      data: {
        userId: user.id,
        type: 'SYSTEM',
        title: 'Admin Action: Application Detail Accessed',
        message: `Accessed full application detail for ${application.id} (PII accessed)`,
        data: {
          action: 'APPLICATION_DETAIL_ACCESS',
          adminId: user.id,
          targetApplicationId: application.id,
          targetUserId: application.userId,
          fieldsAccessed: [
            'id',
            'internshipId',
            'userId',
            'status',
            'coverLetter',
            'resumeUrl',
            'customAnswers',
            'submittedAt',
            'reviewedAt',
            'reviewedBy',
            'internship',
            'user.email',
            'user.profile.fullName',
            'user.profile.avatarUrl',
            'user.profile.bio',
            'user.profile.education',
            'user.profile.skills',
          ],
          timestamp: new Date().toISOString(),
        },
      },
    })

    return NextResponse.json({
      // Full PII returned for detail view
      application: {
        id: application.id,
        internshipId: application.internshipId,
        userId: application.userId,
        status: application.status,
        coverLetter: application.coverLetter,
        resumeUrl: application.resumeUrl,
        customAnswers: application.customAnswers,
        submittedAt: application.submittedAt,
        reviewedAt: application.reviewedAt,
        reviewedBy: application.reviewedBy,
        internship: application.internship,
        user: application.user,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}