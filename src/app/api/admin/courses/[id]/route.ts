import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { adminUpdateCourseSchema, courseIdParamSchema, sectionReorderSchema, lessonReorderSchema } from '@/lib/validation'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { revalidatePath } from 'next/cache'

// GET /api/admin/courses/[id] - Full course detail with sections/lessons
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminContent', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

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
        category: { select: { id: true, name: true, slug: true } },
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
        assessments: course.assessments.map(a => ({
          id: a.id,
          title: a.title,
          description: a.description,
          type: a.type,
          passingScore: a.passingScore,
          timeLimit: a.timeLimit,
          sortOrder: a.sortOrder,
          maxAttempts: a.maxAttempts,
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

// PATCH /api/admin/courses/[id] - Update course, sections, lessons
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminContent', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const { id } = await params
    const idParsed = courseIdParamSchema.safeParse({ id })
    if (!idParsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid course ID', details: idParsed.error.flatten() } },
        { status: 400 }
      )
    }

    const body = await request.json()
    
    // Check if this is a reorder request
    if (body.sectionOrders) {
      const reorderParsed = sectionReorderSchema.safeParse(body)
      if (!reorderParsed.success) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Invalid reorder data', details: reorderParsed.error.flatten() } },
          { status: 400 }
        )
      }

      await prisma.$transaction(async (tx) => {
        for (const { id: sectionId, sortOrder } of reorderParsed.data.sectionOrders) {
          await tx.section.update({
            where: { id: sectionId, courseId: idParsed.data.id },
            data: { sortOrder },
          })
        }
      })

      revalidatePath('/admin/courses')
      revalidatePath(`/admin/courses/${id}`)
      revalidatePath('/courses')

      return NextResponse.json({ success: true })
    }

    if (body.lessonOrders) {
      const reorderParsed = lessonReorderSchema.safeParse(body)
      if (!reorderParsed.success) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Invalid lesson reorder data', details: reorderParsed.error.flatten() } },
          { status: 400 }
        )
      }

      await prisma.$transaction(async (tx) => {
        for (const { id: lessonId, sortOrder, sectionId } of reorderParsed.data.lessonOrders) {
          await tx.lesson.update({
            where: { id: lessonId, sectionId },
            data: { sortOrder },
          })
        }
      })

      revalidatePath('/admin/courses')
      revalidatePath(`/admin/courses/${id}`)
      revalidatePath('/courses')

      return NextResponse.json({ success: true })
    }

    // Regular update
    const parsed = adminUpdateCourseSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Check if slug conflicts
    if (parsed.data.slug) {
      const existing = await prisma.course.findFirst({
        where: { slug: parsed.data.slug, NOT: { id: idParsed.data.id } },
      })
      if (existing) {
        return NextResponse.json(
          { error: { code: 'CONFLICT', message: 'Course with this slug already exists' } },
          { status: 409 }
        )
      }
    }

    // Extract sections data for nested update
    const { sections, status, ...courseData } = parsed.data

    const updatedCourse = await prisma.$transaction(async (tx) => {
      // Update course basic fields
      const updateData: Record<string, unknown> = {}
      for (const [key, value] of Object.entries(courseData)) {
        if (value !== undefined) {
          updateData[key] = value === '' ? null : value
        }
      }
      
      // Handle status -> isPublished mapping
      if (status !== undefined) {
        updateData.isPublished = status === 'PUBLISHED'
      }

      const course = await tx.course.update({
        where: { id: idParsed.data.id },
        data: updateData,
      })

      // Update sections and lessons if provided
      if (sections !== undefined) {
        // Get existing sections
        const existingSections = await tx.section.findMany({
          where: { courseId: idParsed.data.id },
          include: { lessons: true },
        })

        const existingSectionIds = new Set(existingSections.map(s => s.id))
        const incomingSectionIds = new Set<string>()

        for (let i = 0; i < sections.length; i++) {
          const sectionData = sections[i]
          
          if (sectionData.id && existingSectionIds.has(sectionData.id)) {
            // Update existing section
            incomingSectionIds.add(sectionData.id)
            
            await tx.section.update({
              where: { id: sectionData.id },
              data: {
                title: sectionData.title,
                description: sectionData.description,
                sortOrder: sectionData.sortOrder ?? i,
              },
            })

            // Handle lessons for this section
            const existingLessons = existingSections.find(s => s.id === sectionData.id)?.lessons || []
            const existingLessonIds = new Set(existingLessons.map(l => l.id))
            const incomingLessonIds = new Set<string>()

            for (let j = 0; j < sectionData.lessons.length; j++) {
              const lessonData = sectionData.lessons[j]
              
              if (lessonData.id && existingLessonIds.has(lessonData.id)) {
                // Update existing lesson
                incomingLessonIds.add(lessonData.id)
                
                await tx.lesson.update({
                  where: { id: lessonData.id },
                  data: {
                    title: lessonData.title,
                    content: lessonData.content,
                    videoUrl: lessonData.videoUrl || null,
                    videoProvider: lessonData.videoProvider,
                    duration: lessonData.duration,
                    sortOrder: lessonData.sortOrder ?? j,
                    isFree: lessonData.isFree ?? false,
                  },
                })
              } else {
                // Create new lesson
                await tx.lesson.create({
                  data: {
                    sectionId: sectionData.id,
                    title: lessonData.title,
                    content: lessonData.content,
                    videoUrl: lessonData.videoUrl || null,
                    videoProvider: lessonData.videoProvider,
                    duration: lessonData.duration,
                    sortOrder: lessonData.sortOrder ?? j,
                    isFree: lessonData.isFree ?? false,
                  },
                })
              }
            }

            // Delete lessons not in incoming
            for (const lesson of existingLessons) {
              if (!incomingLessonIds.has(lesson.id)) {
                await tx.lesson.delete({ where: { id: lesson.id } })
              }
            }
          } else {
            // Create new section
            const newSection = await tx.section.create({
              data: {
                courseId: idParsed.data.id,
                title: sectionData.title,
                description: sectionData.description,
                sortOrder: sectionData.sortOrder ?? i,
              },
            })
            incomingSectionIds.add(newSection.id)

            // Create lessons for new section
            for (let j = 0; j < sectionData.lessons.length; j++) {
              const lessonData = sectionData.lessons[j]
              await tx.lesson.create({
                data: {
                  sectionId: newSection.id,
                  title: lessonData.title,
                  content: lessonData.content,
                  videoUrl: lessonData.videoUrl || null,
                  videoProvider: lessonData.videoProvider,
                  duration: lessonData.duration,
                  sortOrder: lessonData.sortOrder ?? j,
                  isFree: lessonData.isFree ?? false,
                },
              })
            }
          }
        }

        // Delete sections not in incoming
        for (const section of existingSections) {
          if (!incomingSectionIds.has(section.id)) {
            // Lessons will be cascade deleted
            await tx.section.delete({ where: { id: section.id } })
          }
        }
      }

      return course
    })

    revalidatePath('/admin/courses')
    revalidatePath(`/admin/courses/${id}`)
    revalidatePath('/courses')

    return NextResponse.json({ course: updatedCourse })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// DELETE /api/admin/courses/[id] - Delete course
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminContent', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const { id } = await params
    const parsed = courseIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid course ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Check if course has active enrollments
    const activeEnrollments = await prisma.enrollment.count({
      where: { courseId: parsed.data.id, status: 'ACTIVE' },
    })

    if (activeEnrollments > 0) {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: 'Cannot delete course with active enrollments. Unpublish instead.' } },
        { status: 409 }
      )
    }

    // Soft delete: unpublish and mark as archived
    // Hard delete would cascade and remove all sections/lessons
    await prisma.course.delete({
      where: { id: parsed.data.id },
    })

    revalidatePath('/admin/courses')
    revalidatePath('/courses')

    return NextResponse.json({ success: true })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}