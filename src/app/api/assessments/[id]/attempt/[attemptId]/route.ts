import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, requireAdmin, getCurrentUser } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { attemptIdParamSchema, gradeAttemptSchema } from '@/lib/validation'
import { generateCertificateNumber } from '@/lib/validation/certificate'
import { revalidatePath } from 'next/cache'

// GET /api/assessments/[id]/attempt/[attemptId] - Get attempt details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; attemptId: string }> }
) {
  try {
    const { user, profile } = await getCurrentUser()
    const { id: assessmentId, attemptId } = attemptIdParamSchema.parse(await params)
    const isAdmin = profile?.role === 'ADMIN'

    if (!user && !isAdmin) {
      return NextResponse.json(
        { error: { code: 'UNAUTHENTICATED', message: 'Sign in required' } },
        { status: 401 }
      )
    }

    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      include: {
        assessment: {
          include: {
            questions: {
              select: {
                id: true,
                type: true,
                text: true,
                options: true,
                correctAnswer: isAdmin,
                points: true,
              },
            },
            course: { select: { id: true, title: true, slug: true } },
          },
        },
        user: { select: { id: true, email: true, profile: { select: { fullName: true } } } },
        grader: { select: { id: true, profile: { select: { fullName: true } } } },
      },
    })

    if (!attempt) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Attempt not found' } },
        { status: 404 }
      )
    }

    // Authorization: user owns attempt, or admin, or grader
    const isOwner = user?.id === attempt.userId
    const isGrader = attempt.graderId === user?.id

    if (!isOwner && !isAdmin && !isGrader) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Not authorized to view this attempt' } },
        { status: 403 }
      )
    }

    return NextResponse.json({
      attempt: {
        id: attempt.id,
        userId: attempt.userId,
        assessmentId: attempt.assessmentId,
        answers: attempt.answers,
        score: attempt.score,
        status: attempt.status,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        gradedAt: attempt.gradedAt,
        graderId: attempt.graderId,
        assessment: attempt.assessment,
        user: attempt.user,
        grader: attempt.grader,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// PATCH /api/assessments/[id]/attempt/[attemptId]/grade - Manual grading (admin only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; attemptId: string }> }
) {
  try {
    const { user } = await requireAdmin()
    const { id: assessmentId, attemptId } = attemptIdParamSchema.parse(await params)
    const body = await request.json()

    const parsed = gradeAttemptSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      include: {
        assessment: { include: { course: { select: { id: true, slug: true } } } },
      },
    })

    if (!attempt) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Attempt not found' } },
        { status: 404 }
      )
    }

    if (attempt.assessmentId !== assessmentId) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Attempt does not belong to this assessment' } },
        { status: 400 }
      )
    }

    if (attempt.status === 'GRADED' || attempt.status === 'PASSED' || attempt.status === 'FAILED') {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: 'Attempt already graded' } },
        { status: 409 }
      )
    }

    const { score, feedback } = parsed.data
    const status = score >= attempt.assessment.passingScore ? 'PASSED' : 'FAILED'

    const updated = await prisma.assessmentAttempt.update({
      where: { id: attemptId },
      data: {
        score,
        status,
        gradedAt: new Date(),
        graderId: user.id,
      },
    })

    // Create notification for student
    await prisma.notification.create({
      data: {
        userId: attempt.userId,
        type: 'ASSESSMENT_GRADED',
        title: 'Assessment Graded',
        message: `Your assessment "${attempt.assessment.title}" has been graded. Score: ${score}%`,
        data: { attemptId: attempt.id, assessmentId, score, status, feedback },
      },
    })

    // If passed, check certificate eligibility
    if (status === 'PASSED') {
      await checkCertificateEligibility(attempt.userId, attempt.assessment.courseId)
    }

    revalidatePath(`/courses/${attempt.assessment.course.slug}/assessments/${assessmentId}`)
    revalidatePath(`/admin/assessments/${assessmentId}/attempts`)
    revalidatePath(`/dashboard`)

    return NextResponse.json({
      attempt: {
        id: updated.id,
        status: updated.status,
        score: updated.score,
        gradedAt: updated.gradedAt,
        graderId: updated.graderId,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// Helper function to check certificate eligibility
async function checkCertificateEligibility(userId: string, courseId: string) {
  try {
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      include: {
        course: {
          include: {
            assessments: {
              where: { type: { in: ['QUIZ', 'ASSIGNMENT', 'PROJECT'] } },
              include: {
                attempts: {
                  where: { userId },
                  orderBy: { startedAt: 'desc' },
                  take: 1,
                },
              },
            },
          },
        },
      },
    })

    if (!enrollment || enrollment.progress < 100 || enrollment.status !== 'COMPLETED') {
      return
    }

    const allAssessmentsPassed = enrollment.course.assessments.every(assessment => {
      const latestAttempt = assessment.attempts[0]
      if (!latestAttempt) return false
      return latestAttempt.status === 'PASSED'
    })

    if (!allAssessmentsPassed) {
      return
    }

    const existingCertificate = await prisma.certificate.findFirst({
      where: { userId, courseId },
    })

    if (existingCertificate) {
      return
    }

    // Use centralized certificate number generation
    const certificateNumber = generateCertificateNumber()

    // Create certificate with upsert to handle unique constraint (MEDIUM-001)
    try {
      const certificate = await prisma.certificate.upsert({
        where: {
          userId_courseId: { userId, courseId },
        },
        update: {},
        create: {
          userId,
          courseId,
          certificateNumber,
          issuedAt: new Date(),
          verifiedAt: new Date(),
          issuedWithoutCourse: false,
        },
      })

      await prisma.notification.create({
        data: {
          userId,
          type: 'CERTIFICATE_ISSUED',
          title: 'Certificate Earned!',
          message: `You have earned a certificate for completing ${enrollment.course.title}`,
          data: { certificateId: certificate.id, certificateNumber },
        },
      })
    } catch (error) {
      // If upsert fails due to race condition, certificate already exists
      console.log('Certificate already exists for user/course')
    }
  } catch (error) {
    console.error('Certificate eligibility check failed:', error)
  }
}