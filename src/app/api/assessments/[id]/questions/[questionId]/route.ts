import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { updateQuestionSchema, questionIdParamSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// PATCH /api/assessments/[id]/questions/[questionId] - Update question (admin only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  try {
    await requireAdmin()
    const rawParams = await params
    const { assessmentId, questionId } = questionIdParamSchema.parse({
      assessmentId: rawParams.id,
      questionId: rawParams.questionId,
    })
    const body = await request.json()

    const parsed = updateQuestionSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const question = await prisma.question.findUnique({ where: { id: questionId } })
    if (!question || question.assessmentId !== assessmentId) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Question not found' } },
        { status: 404 }
      )
    }

    const assessment = await prisma.assessment.findUnique({ where: { id: assessmentId } })
    if (!assessment) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Assessment not found' } },
        { status: 404 }
      )
    }

    const updated = await prisma.question.update({
      where: { id: questionId },
      data: parsed.data,
    })

    revalidatePath(`/admin/courses/${assessment.courseId}/assessments/${assessmentId}`)

    return NextResponse.json({ question: updated })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// DELETE /api/assessments/[id]/questions/[questionId] - Delete question (admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  try {
    await requireAdmin()
    const rawParams = await params
    const { assessmentId, questionId } = questionIdParamSchema.parse({
      assessmentId: rawParams.id,
      questionId: rawParams.questionId,
    })

    const question = await prisma.question.findUnique({ where: { id: questionId } })
    if (!question || question.assessmentId !== assessmentId) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Question not found' } },
        { status: 404 }
      )
    }

    const assessment = await prisma.assessment.findUnique({ where: { id: assessmentId } })
    if (!assessment) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Assessment not found' } },
        { status: 404 }
      )
    }

    await prisma.question.delete({ where: { id: questionId } })

    revalidatePath(`/admin/courses/${assessment.courseId}/assessments/${assessmentId}`)

    return NextResponse.json({ success: true })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}