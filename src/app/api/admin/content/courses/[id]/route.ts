import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { courseIdParamSchema, adminUpdateCourseSchema } from '@/lib/validation'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { revalidatePath } from 'next/cache'

// GET /api/admin/content/courses/[id] - Get course detail with sections/lessons
export async function GET(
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
      },
    })

    if (!course) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Course not found' } },
        { status: 404 }
      )
    }

    return NextResponse.json({ course })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// PATCH /api/admin/content/courses/[id] - Update course (with sections/lessons)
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
    const validated = adminUpdateCourseSchema.safeParse(body)
    if (!validated.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: validated.error.flatten() } },
        { status: 400 }
      )
    }

    const { sections, ...courseData } = validated.data

    const course = await prisma.$transaction(async (tx) => {
      // Update course metadata
      const updatedCourse = await tx.course.update({
        where: { id: parsed.data.id },
        data: courseData,
      })

      // Handle sections and lessons if provided
      if (sections !== undefined) {
        // Get existing sections
        const existingSections = await tx.section.findMany({
          where: { courseId: parsed.data.id },
          include: { lessons: true },
        })
        const existingSectionIds = new Set(existingSections.map(s => s.id))
        const incomingSectionIds = new Set<string>()

        for (let i = 0; i < sections.length; i++) {
          const sectionData = sections[i]
          const { lessons, ...sectionFields } = sectionData

          let section
          if (sectionData.id && existingSectionIds.has(sectionData.id)) {
            // Update existing section
            incomingSectionIds.add(sectionData.id)
            section = await tx.section.update({
              where: { id: sectionData.id },
              data: { ...sectionFields, sortOrder: i },
            })
          } else {
            // Create new section
            section = await tx.section.create({
              data: { ...sectionFields, courseId: parsed.data.id, sortOrder: i },
            })
            incomingSectionIds.add(section.id)
          }

          // Handle lessons for this section
          if (lessons !== undefined) {
            const existingLessons = await tx.lesson.findMany({
              where: { sectionId: section.id },
            })
            const existingLessonIds = new Set(existingLessons.map(l => l.id))
            const incomingLessonIds = new Set<string>()

            for (let j = 0; j < lessons.length; j++) {
              const lessonData = lessons[j]
              const { id: lessonId, ...lessonFields } = lessonData

              let lesson
              if (lessonId && existingLessonIds.has(lessonId)) {
                // Update existing lesson
                incomingLessonIds.add(lessonId)
                lesson = await tx.lesson.update({
                  where: { id: lessonId },
                  data: { ...lessonFields, sortOrder: j },
                })
              } else {
                // Create new lesson
                lesson = await tx.lesson.create({
                  data: { ...lessonFields, sectionId: section.id, sortOrder: j },
                })
                incomingLessonIds.add(lesson.id)
              }
            }

            // Delete lessons not in incoming data
            const lessonsToDelete = existingLessonIds.difference(incomingLessonIds)
            if (lessonsToDelete.size > 0) {
              await tx.lesson.deleteMany({
                where: { id: { in: Array.from(lessonsToDelete) } },
              })
            }
          }
        }

        // Delete sections not in incoming data
        const sectionsToDelete = existingSectionIds.difference(incomingSectionIds)
        if (sectionsToDelete.size > 0) {
          await tx.section.deleteMany({
            where: { id: { in: Array.from(sectionsToDelete) } },
          })
        }
      }

      // Return updated course with sections/lessons
      return tx.course.findUnique({
        where: { id: parsed.data.id },
        include: {
          category: true,
          sections: {
            include: {
              lessons: { orderBy: { sortOrder: 'asc' } },
            },
            orderBy: { sortOrder: 'asc' },
          },
        },
      })
    })

    revalidatePath('/admin/content/courses')
    revalidatePath(`/admin/content/courses/${parsed.data.id}`)
    revalidatePath('/courses')
    revalidatePath(`/courses/${course?.slug}`)

    return NextResponse.json({ course })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// DELETE /api/admin/content/courses/[id] - Delete course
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

    const course = await prisma.course.findUnique({
      where: { id: parsed.data.id },
      include: {
        _count: {
          select: { enrollments: { where: { status: 'ACTIVE' } } },
        },
      },
    })

    if (!course) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Course not found' } },
        { status: 404 }
      )
    }

    // Check for active enrollments
    if (course._count.enrollments > 0) {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: 'Cannot delete course with active enrollments' } },
        { status: 409 }
      )
    }

    await prisma.course.delete({ where: { id: parsed.data.id } })

    revalidatePath('/admin/content/courses')
    revalidatePath('/courses')

    return NextResponse.json({ success: true })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}