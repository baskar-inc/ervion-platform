import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, getCurrentUser } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { createQuestionSchema, questionIdParamSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// GET /api/assessments/[id]/questions - List questions for assessment
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rawParams = await params
    const { assessmentId } = questionIdParamSchema.parse({ assessmentId: rawParams.id })

    // Check if user is admin
    const { profile } = await getCurrentUser()
    const isAdmin = profile?.role === 'ADMIN'

    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      include: {
        course: { select: { isPublished: true } },
        questions: {
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            type: true,
            text: true,
            options: true,
            correctAnswer: isAdmin,
            points: true,
            sortOrder: true,
          },
        },
      },
    })

    if (!assessment) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Assessment not found' } },
        { status: 404 }
      )
    }

    // Non-admins can only access published assessments in published courses
    if (!isAdmin && !assessment.course.isPublished) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Assessment not available' } },
        { status: 403 }
      )
    }

    return NextResponse.json({
      questions: assessment.questions,
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// POST /api/assessments/[id]/questions - Add question (admin only)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const rawParams = await params
    const { assessmentId } = questionIdParamSchema.parse({ assessmentId: rawParams.id })
    const body = await request.json()

    const parsed = createQuestionSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const assessment = await prisma.assessment.findUnique({ where: { id: assessmentId } })
    if (!assessment) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Assessment not found' } },
        { status: 404 }
      )
    }

    const question = await prisma.question.create({
      data: {
        assessmentId,
        type: parsed.data.type,
        text: parsed.data.text,
        options: parsed.data.options,
        correctAnswer: parsed.data.correctAnswer ?? undefined,
        points: parsed.data.points,
        sortOrder: parsed.data.sortOrder,
      },
    })

    revalidatePath(`/admin/courses/${assessment.courseId}/assessments/${assessmentId}`)

    return NextResponse.json({ question }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}