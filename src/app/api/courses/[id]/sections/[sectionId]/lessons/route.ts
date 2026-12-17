import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { createLessonSchema, lessonIdParamSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// POST /api/courses/[id]/sections/[sectionId]/lessons - Add lesson (admin only)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    await requireAdmin()
    const { id: courseId, sectionId } = await params
    const parsed = lessonIdParamSchema.shape.courseId.safeParse(courseId)
    const sectionParsed = lessonIdParamSchema.shape.sectionId.safeParse(sectionId)
    if (!parsed.success || !sectionParsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid IDs' } },
        { status: 400 }
      )
    }

    const body = await request.json()
    const validated = createLessonSchema.safeParse(body)
    if (!validated.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: validated.error.flatten() } },
        { status: 400 }
      )
    }

    // Verify section exists and belongs to course
    const section = await prisma.section.findFirst({
      where: { id: sectionParsed.data, courseId: parsed.data },
      include: { course: true },
    })

    if (!section) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Section not found' } },
        { status: 404 }
      )
    }

    const lesson = await prisma.lesson.create({
      data: {
        sectionId: sectionParsed.data,
        title: validated.data.title,
        content: validated.data.content,
        videoUrl: validated.data.videoUrl || null,
        videoProvider: validated.data.videoProvider,
        duration: validated.data.duration,
        sortOrder: validated.data.sortOrder,
        isFree: validated.data.isFree,
      },
    })

    revalidatePath('/admin/courses')
    revalidatePath(`/courses/${section.course.slug}`)

    return NextResponse.json({ lesson }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}