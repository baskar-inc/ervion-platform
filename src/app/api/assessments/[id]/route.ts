import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, getCurrentUser } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { updateAssessmentSchema, assessmentIdParamSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// GET /api/assessments/[id] - Assessment detail
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = assessmentIdParamSchema.parse(await params)

    // Check if user is admin to see correct answers for draft assessments
    const { user, profile } = await getCurrentUser()
    const isAdmin = profile?.role === 'ADMIN'

    const assessment = await prisma.assessment.findUnique({
      where: { id },
      include: {
        course: { select: { id: true, title: true, slug: true, isPublished: true } },
        questions: {
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            type: true,
            text: true,
            options: true,
            correctAnswer: isAdmin, // Only include correctAnswer for admins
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
    if (!isAdmin && (!assessment.course.isPublished)) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Assessment not available' } },
        { status: 403 }
      )
    }

    return NextResponse.json({
      assessment: {
        id: assessment.id,
        courseId: assessment.courseId,
        title: assessment.title,
        description: assessment.description,
        type: assessment.type,
        passingScore: assessment.passingScore,
        timeLimit: assessment.timeLimit,
        sortOrder: assessment.sortOrder,
        course: assessment.course,
        questions: assessment.questions,
        createdAt: assessment.createdAt,
        updatedAt: assessment.updatedAt,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// PATCH /api/assessments/[id] - Update assessment (admin only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = assessmentIdParamSchema.parse(await params)
    const body = await request.json()

    const parsed = updateAssessmentSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const assessment = await prisma.assessment.findUnique({ where: { id } })
    if (!assessment) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Assessment not found' } },
        { status: 404 }
      )
    }

    const updated = await prisma.assessment.update({
      where: { id },
      data: parsed.data,
    })

    revalidatePath(`/admin/courses/${assessment.courseId}/assessments`)
    revalidatePath(`/courses/${assessment.courseId}`)

    return NextResponse.json({ assessment: updated })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// DELETE /api/assessments/[id] - Delete assessment (admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = assessmentIdParamSchema.parse(await params)

    const assessment = await prisma.assessment.findUnique({ where: { id } })
    if (!assessment) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Assessment not found' } },
        { status: 404 }
      )
    }

    await prisma.assessment.delete({ where: { id } })

    revalidatePath(`/admin/courses/${assessment.courseId}/assessments`)
    revalidatePath(`/courses/${assessment.courseId}`)

    return NextResponse.json({ success: true })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}