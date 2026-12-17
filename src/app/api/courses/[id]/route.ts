import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, getCurrentUser } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { updateCourseSchema, courseIdParamSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// GET /api/courses/[id] - Course detail (public if published, auth if draft)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const parsed = courseIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid course ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const { user } = await getCurrentUser()
    const isAdmin = user ? await checkAdmin(user.id) : false

    const course = await prisma.course.findUnique({
      where: { id: parsed.data.id },
      include: {
        category: true,
        sections: {
          include: {
            lessons: {
              orderBy: { sortOrder: 'asc' },
            },
          },
          orderBy: { sortOrder: 'asc' },
        },
        assessments: {
          orderBy: { sortOrder: 'asc' },
        },
        _count: { select: { enrollments: true } },
      },
    })

    if (!course) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Course not found' } },
        { status: 404 }
      )
    }

    // Check access: published courses are public, drafts require auth + enrollment or admin
    if (!course.isPublished && !isAdmin) {
      if (!user) {
        return NextResponse.json(
          { error: { code: 'UNAUTHENTICATED', message: 'Authentication required' } },
          { status: 401 }
        )
      }

      // Check if user is enrolled
      const enrollment = await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
      })

      if (!enrollment) {
        return NextResponse.json(
          { error: { code: 'FORBIDDEN', message: 'Course not available' } },
          { status: 403 }
        )
      }
    }

    return NextResponse.json({
      course: {
        id: course.id,
        title: course.title,
        slug: course.slug,
        description: course.description,
        thumbnailUrl: course.thumbnailUrl,
        level: course.level,
        duration: course.duration,
        isPublished: course.isPublished,
        category: course.category,
        sections: course.sections.map(section => ({
          id: section.id,
          title: section.title,
          description: section.description,
          sortOrder: section.sortOrder,
          lessons: section.lessons.map(lesson => ({
            id: lesson.id,
            title: lesson.title,
            content: lesson.content,
            videoUrl: lesson.videoUrl,
            videoProvider: lesson.videoProvider,
            duration: lesson.duration,
            sortOrder: lesson.sortOrder,
            isFree: lesson.isFree,
          })),
        })),
        assessments: course.assessments.map(assessment => ({
          id: assessment.id,
          title: assessment.title,
          description: assessment.description,
          type: assessment.type,
          passingScore: assessment.passingScore,
          timeLimit: assessment.timeLimit,
          sortOrder: assessment.sortOrder,
        })),
        enrollmentCount: course._count.enrollments,
        createdAt: course.createdAt,
        updatedAt: course.updatedAt,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// PATCH /api/courses/[id] - Update course (admin only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = await params
    const parsed = courseIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid course ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const body = await request.json()
    const validated = updateCourseSchema.safeParse(body)
    if (!validated.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: validated.error.flatten() } },
        { status: 400 }
      )
    }

    // Check if slug conflicts
    if (validated.data.slug) {
      const existing = await prisma.course.findFirst({
        where: { slug: validated.data.slug, NOT: { id: parsed.data.id } },
      })
      if (existing) {
        return NextResponse.json(
          { error: { code: 'CONFLICT', message: 'Course with this slug already exists' } },
          { status: 409 }
        )
      }
    }

    const updateData: Record<string, unknown> = {}
    if (validated.data.title !== undefined) updateData.title = validated.data.title
    if (validated.data.slug !== undefined) updateData.slug = validated.data.slug
    if (validated.data.description !== undefined) updateData.description = validated.data.description
    if (validated.data.categoryId !== undefined) updateData.categoryId = validated.data.categoryId
    if (validated.data.level !== undefined) updateData.level = validated.data.level
    if (validated.data.duration !== undefined) updateData.duration = validated.data.duration
    if (validated.data.thumbnailUrl !== undefined) updateData.thumbnailUrl = validated.data.thumbnailUrl || null

    const course = await prisma.course.update({
      where: { id: parsed.data.id },
      data: updateData,
      include: { category: true },
    })

    revalidatePath('/admin/courses')
    revalidatePath('/courses')
    revalidatePath(`/courses/${course.slug}`)

    return NextResponse.json({ course })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// DELETE /api/courses/[id] - Delete course (admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = await params
    const parsed = courseIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid course ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Check if course has enrollments
    const enrollmentCount = await prisma.enrollment.count({
      where: { courseId: parsed.data.id },
    })

    if (enrollmentCount > 0) {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: 'Cannot delete course with active enrollments. Unpublish instead.' } },
        { status: 409 }
      )
    }

    await prisma.course.delete({ where: { id: parsed.data.id } })

    revalidatePath('/admin/courses')
    revalidatePath('/courses')

    return NextResponse.json({ success: true })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

async function checkAdmin(userId: string): Promise<boolean> {
  const supabase = createServerSupabaseClient()
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .single<{ role: 'STUDENT' | 'ADMIN' }>()
  return profile?.role === 'ADMIN'
}