import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { updateLessonSchema, lessonIdParamSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// PATCH /api/courses/[id]/sections/[sectionId]/lessons/[lessonId] - Update lesson (admin only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; sectionId: string; lessonId: string }> }
) {
  try {
    await requireAdmin()
    const { id: courseId, sectionId, lessonId } = await params
    const parsed = lessonIdParamSchema.safeParse({ courseId, sectionId, lessonId })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid IDs', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const body = await request.json()
    const validated = updateLessonSchema.safeParse(body)
    if (!validated.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: validated.error.flatten() } },
        { status: 400 }
      )
    }

    const lesson = await prisma.lesson.findFirst({
      where: { 
        id: parsed.data.lessonId, 
        section: { id: parsed.data.sectionId, courseId: parsed.data.courseId } 
      },
      include: { section: { include: { course: true } } },
    })

    if (!lesson) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Lesson not found' } },
        { status: 404 }
      )
    }

    const updateData: Record<string, unknown> = {}
    if (validated.data.title !== undefined) updateData.title = validated.data.title
    if (validated.data.content !== undefined) updateData.content = validated.data.content
    if (validated.data.videoUrl !== undefined) updateData.videoUrl = validated.data.videoUrl || null
    if (validated.data.videoProvider !== undefined) updateData.videoProvider = validated.data.videoProvider
    if (validated.data.duration !== undefined) updateData.duration = validated.data.duration
    if (validated.data.sortOrder !== undefined) updateData.sortOrder = validated.data.sortOrder
    if (validated.data.isFree !== undefined) updateData.isFree = validated.data.isFree

    const updated = await prisma.lesson.update({
      where: { id: parsed.data.lessonId },
      data: updateData,
    })

    revalidatePath('/admin/courses')
    revalidatePath(`/courses/${lesson.section.course.slug}`)

    return NextResponse.json({ lesson: updated })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// DELETE /api/courses/[id]/sections/[sectionId]/lessons/[lessonId] - Delete lesson (admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; sectionId: string; lessonId: string }> }
) {
  try {
    await requireAdmin()
    const { id: courseId, sectionId, lessonId } = await params
    const parsed = lessonIdParamSchema.safeParse({ courseId, sectionId, lessonId })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid IDs', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const lesson = await prisma.lesson.findFirst({
      where: { 
        id: parsed.data.lessonId, 
        section: { id: parsed.data.sectionId, courseId: parsed.data.courseId } 
      },
      include: { section: { include: { course: true } } },
    })

    if (!lesson) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Lesson not found' } },
        { status: 404 }
      )
    }

    await prisma.lesson.delete({ where: { id: parsed.data.lessonId } })

    revalidatePath('/admin/courses')
    revalidatePath(`/courses/${lesson.section.course.slug}`)

    return NextResponse.json({ success: true })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}