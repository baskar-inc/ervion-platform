import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { submitAttemptSchema, attemptIdParamSchema } from '@/lib/validation'
import { generateCertificateNumber } from '@/lib/validation/certificate'
import { revalidatePath } from 'next/cache'

// POST /api/assessments/[id]/attempt/[attemptId]/submit - Submit assessment attempt
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; attemptId: string }> }
) {
  try {
    const { user } = await requireAuth()
    const { id: assessmentId, attemptId } = attemptIdParamSchema.parse(await params)
    const body = await request.json()

    const parsed = submitAttemptSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Get attempt with assessment and questions
    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      include: {
        assessment: {
          include: {
            questions: true,
            course: { select: { id: true, slug: true } },
          },
        },
      },
    })

    if (!attempt) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Attempt not found' } },
        { status: 404 }
      )
    }

    if (attempt.userId !== user.id) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Not authorized to submit this attempt' } },
        { status: 403 }
      )
    }

    if (attempt.assessmentId !== assessmentId) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Attempt does not belong to this assessment' } },
        { status: 400 }
      )
    }

    if (attempt.status !== 'IN_PROGRESS') {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: 'Attempt already submitted or graded' } },
        { status: 409 }
      )
    }

    // HIGH-002: Validate answers against assessment questions
    const questions = attempt.assessment.questions
    const questionIds = new Set(questions.map(q => q.id))
    const submittedQuestionIds = Object.keys(parsed.data.answers)

    // Check for extra question IDs not in assessment
    for (const submittedId of submittedQuestionIds) {
      if (!questionIds.has(submittedId)) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: `Invalid question ID: ${submittedId}` } },
          { status: 400 }
        )
      }
    }

    // Check for required questions not answered (for QUIZ type, all questions are required)
    if (attempt.assessment.type === 'QUIZ') {
      for (const question of questions) {
        if (!(question.id in parsed.data.answers)) {
          return NextResponse.json(
            { error: { code: 'VALIDATION_ERROR', message: `Missing answer for required question: ${question.id}` } },
            { status: 400 }
          )
        }
      }
    }

    // Validate answer types match question types
    for (const question of questions) {
      const userAnswer = parsed.data.answers[question.id]
      if (userAnswer === undefined) continue

      const isValid = validateAnswerType(question.type, userAnswer)
      if (!isValid) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: `Answer type mismatch for question ${question.id}. Expected ${question.type}.` } },
          { status: 400 }
        )
      }
    }

    // Check time limit
    if (attempt.assessment.timeLimit) {
      const timeElapsed = (Date.now() - new Date(attempt.startedAt).getTime()) / (1000 * 60) // minutes
      if (timeElapsed > attempt.assessment.timeLimit) {
        // Auto-submit as failed due to time limit
        const updated = await prisma.assessmentAttempt.update({
          where: { id: attemptId },
          data: {
            answers: parsed.data.answers as Prisma.InputJsonValue,
            status: 'FAILED',
            score: 0,
            submittedAt: new Date(),
            gradedAt: new Date(),
          },
        })

        revalidatePath(`/courses/${attempt.assessment.course.slug}/assessments/${assessmentId}`)

        return NextResponse.json({
          attempt: {
            id: updated.id,
            status: updated.status,
            score: updated.score,
            submittedAt: updated.submittedAt,
            gradedAt: updated.gradedAt,
          },
        })
      }
    }

    // Grade the attempt
    let score: number | null = null
    let status: 'SUBMITTED' | 'GRADED' | 'PASSED' | 'FAILED' = 'SUBMITTED'

    if (attempt.assessment.type === 'QUIZ') {
      // Auto-grade quiz
      const questions = attempt.assessment.questions
      let totalPoints = 0
      let earnedPoints = 0

      for (const question of questions) {
        totalPoints += question.points
        const userAnswer = parsed.data.answers[question.id]
        
        if (userAnswer !== undefined && question.correctAnswer !== null) {
          // Compare answers - handle different types
          const isCorrect = JSON.stringify(userAnswer) === JSON.stringify(question.correctAnswer)
          if (isCorrect) {
            earnedPoints += question.points
          }
        }
      }

      score = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0
      status = score >= attempt.assessment.passingScore ? 'PASSED' : 'FAILED'
    } else {
      // Assignment/Project - requires manual grading
      status = 'SUBMITTED'
    }

    const updated = await prisma.assessmentAttempt.update({
      where: { id: attemptId },
      data: {
        answers: parsed.data.answers as Prisma.InputJsonValue,
        score,
        status,
        submittedAt: new Date(),
        gradedAt: status !== 'SUBMITTED' ? new Date() : null,
      },
    })

    // If passed and it's a quiz, check for certificate eligibility
    if (status === 'PASSED') {
      await checkCertificateEligibility(user.id, attempt.assessment.courseId)
    }

    revalidatePath(`/courses/${attempt.assessment.course.slug}/assessments/${assessmentId}`)
    revalidatePath(`/dashboard`)

    return NextResponse.json({
      attempt: {
        id: updated.id,
        status: updated.status,
        score: updated.score,
        submittedAt: updated.submittedAt,
        gradedAt: updated.gradedAt,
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
    // Check if user is enrolled and progress is 100%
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
      return // Not eligible yet
    }

    // Check if all required assessments are passed
    const allAssessmentsPassed = enrollment.course.assessments.every(assessment => {
      const latestAttempt = assessment.attempts[0]
      if (!latestAttempt) return false
      return latestAttempt.status === 'PASSED'
    })

    if (!allAssessmentsPassed) {
      return // Not all assessments passed
    }

    // Generate certificate number
    const certificateNumber = generateCertificateNumber()

    // Create certificate with upsert to handle unique constraint (MEDIUM-001)
    try {
      const certificate = await prisma.certificate.upsert({
        where: {
          userId_courseId: { userId, courseId: courseId! },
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

      // Create notification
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
      return
    }
  } catch (error) {
    console.error('Certificate eligibility check failed:', error)
    // Don't throw - this is a background check
  }
}

// HIGH-002: Validate answer type matches question type
function validateAnswerType(questionType: string, answer: unknown): boolean {
  switch (questionType) {
    case 'MULTIPLE_CHOICE':
      return Array.isArray(answer) && answer.every(a => typeof a === 'string')
    case 'TRUE_FALSE':
      return typeof answer === 'boolean'
    case 'SHORT_ANSWER':
      return typeof answer === 'string'
    case 'CODE':
      return typeof answer === 'string' || (typeof answer === 'object' && answer !== null)
    default:
      return false
  }
}