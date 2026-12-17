import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { createSectionSchema, sectionIdParamSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// POST /api/courses/[id]/sections - Add section (admin only)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: courseId } = await params
    const parsed = sectionIdParamSchema.shape.courseId.safeParse(courseId)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid course ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const body = await request.json()
    const validated = createSectionSchema.safeParse(body)
    if (!validated.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: validated.error.flatten() } },
        { status: 400 }
      )
    }

    // Verify course exists
    const course = await prisma.course.findUnique({ where: { id: parsed.data } })
    if (!course) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Course not found' } },
        { status: 404 }
      )
    }

    const section = await prisma.section.create({
      data: {
        courseId: parsed.data,
        title: validated.data.title,
        description: validated.data.description,
        sortOrder: validated.data.sortOrder,
      },
    })

    revalidatePath('/admin/courses')
    revalidatePath(`/courses/${course.slug}`)

    return NextResponse.json({ section }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}