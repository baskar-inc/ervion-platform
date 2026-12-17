import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { startAttemptSchema, submitAttemptSchema, attemptIdParamSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// POST /api/assessments/[id]/attempt - Start assessment attempt
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAuth()
    const { id: assessmentId } = attemptIdParamSchema.parse(await params)
    const body = await request.json()

    const parsed = startAttemptSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Check if assessment exists and get course info
    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      include: { course: { select: { id: true, isPublished: true } } },
    })

    if (!assessment) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Assessment not found' } },
        { status: 404 }
      )
    }

    if (!assessment.course.isPublished) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Assessment not available' } },
        { status: 403 }
      )
    }

    // Check if user is enrolled in the course
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: assessment.courseId } },
    })

    if (!enrollment || enrollment.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'You must be enrolled in this course to attempt the assessment' } },
        { status: 403 }
      )
    }

    // Check if there's already an in-progress attempt
    const existingAttempt = await prisma.assessmentAttempt.findFirst({
      where: {
        userId: user.id,
        assessmentId,
        status: 'IN_PROGRESS',
      },
    })

    if (existingAttempt) {
      return NextResponse.json({
        attempt: {
          id: existingAttempt.id,
          status: existingAttempt.status,
          startedAt: existingAttempt.startedAt,
        },
      })
    }

    // HIGH-001: Enforce maxAttempts limit
    const completedAttemptsCount = await prisma.assessmentAttempt.count({
      where: {
        userId: user.id,
        assessmentId,
        status: { in: ['SUBMITTED', 'GRADED', 'PASSED', 'FAILED'] },
      },
    })

    if (completedAttemptsCount >= assessment.maxAttempts) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: `Maximum attempts (${assessment.maxAttempts}) reached for this assessment` } },
        { status: 403 }
      )
    }

    // Create new attempt
    const attempt = await prisma.assessmentAttempt.create({
      data: {
        userId: user.id,
        assessmentId,
        answers: {} as Prisma.InputJsonValue,
        status: 'IN_PROGRESS',
      },
    })

    return NextResponse.json({
      attempt: {
        id: attempt.id,
        status: attempt.status,
        startedAt: attempt.startedAt,
      },
    }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}