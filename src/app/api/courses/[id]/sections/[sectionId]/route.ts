import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { updateSectionSchema, sectionIdParamSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// PATCH /api/courses/[id]/sections/[sectionId] - Update section (admin only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    await requireAdmin()
    const { id: courseId, sectionId } = await params
    const parsed = sectionIdParamSchema.safeParse({ courseId, sectionId })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid IDs', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const body = await request.json()
    const validated = updateSectionSchema.safeParse(body)
    if (!validated.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: validated.error.flatten() } },
        { status: 400 }
      )
    }

    const section = await prisma.section.findFirst({
      where: { id: parsed.data.sectionId, courseId: parsed.data.courseId },
    })

    if (!section) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Section not found' } },
        { status: 404 }
      )
    }

    const updateData: Record<string, unknown> = {}
    if (validated.data.title !== undefined) updateData.title = validated.data.title
    if (validated.data.description !== undefined) updateData.description = validated.data.description
    if (validated.data.sortOrder !== undefined) updateData.sortOrder = validated.data.sortOrder

    const updated = await prisma.section.update({
      where: { id: parsed.data.sectionId },
      data: updateData,
    })

    const course = await prisma.course.findUnique({ where: { id: parsed.data.courseId } })
    if (course) {
      revalidatePath('/admin/courses')
      revalidatePath(`/courses/${course.slug}`)
    }

    return NextResponse.json({ section: updated })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// DELETE /api/courses/[id]/sections/[sectionId] - Delete section (admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    await requireAdmin()
    const { id: courseId, sectionId } = await params
    const parsed = sectionIdParamSchema.safeParse({ courseId, sectionId })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid IDs', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const section = await prisma.section.findFirst({
      where: { id: parsed.data.sectionId, courseId: parsed.data.courseId },
      include: { course: true },
    })

    if (!section) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Section not found' } },
        { status: 404 }
      )
    }

    await prisma.section.delete({ where: { id: parsed.data.sectionId } })

    revalidatePath('/admin/courses')
    revalidatePath(`/courses/${section.course.slug}`)

    return NextResponse.json({ success: true })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}