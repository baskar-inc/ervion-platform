import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { updateLessonProgressSchema, enrollmentCourseIdParamSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// GET /api/enrollments/[courseId]/progress - Enrollment detail with progress
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { user } = await requireAuth()
    const { courseId } = await params
    const parsed = enrollmentCourseIdParamSchema.safeParse({ courseId })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid course ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: parsed.data.courseId } },
      include: {
        course: {
          include: {
            sections: {
              include: {
                lessons: {
                  orderBy: { sortOrder: 'asc' },
                  select: { id: true, title: true, sortOrder: true, sectionId: true, isFree: true },
                },
              },
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
        lessonProgress: {
          select: { id: true, lessonId: true, completed: true, completedAt: true },
        },
      },
    })

    if (!enrollment) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Enrollment not found' } },
        { status: 404 }
      )
    }

    const completedLessons = enrollment.lessonProgress.filter(lp => lp.completed).length
    const totalLessons = enrollment.course.sections.flatMap(s => s.lessons).length
    const percentage = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

    return NextResponse.json({
      enrollment: {
        id: enrollment.id,
        courseId: enrollment.courseId,
        status: enrollment.status,
        progress: enrollment.progress,
        enrolledAt: enrollment.enrolledAt,
        completedAt: enrollment.completedAt,
      },
      course: {
        id: enrollment.course.id,
        title: enrollment.course.title,
        slug: enrollment.course.slug,
        sections: enrollment.course.sections.map(section => ({
          id: section.id,
          title: section.title,
          sortOrder: section.sortOrder,
          lessons: section.lessons,
        })),
      },
      lessonProgress: enrollment.lessonProgress.map(lp => ({
        id: lp.id,
        lessonId: lp.lessonId,
        completed: lp.completed,
        completedAt: lp.completedAt,
      })),
      stats: {
        completedLessons,
        totalLessons,
        percentage,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// PATCH /api/enrollments/[courseId]/progress - Update lesson progress
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { user } = await requireAuth()
    const { courseId } = await params
    const parsed = enrollmentCourseIdParamSchema.safeParse({ courseId })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid course ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const body = await request.json()
    const validated = updateLessonProgressSchema.safeParse(body)
    if (!validated.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: validated.error.flatten() } },
        { status: 400 }
      )
    }

    // Verify enrollment exists
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: parsed.data.courseId } },
      include: { course: true },
    })

    if (!enrollment) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Enrollment not found' } },
        { status: 404 }
      )
    }

    // Verify lesson belongs to course
    const lesson = await prisma.lesson.findFirst({
      where: { 
        id: validated.data.lessonId,
        section: { courseId: parsed.data.courseId },
      },
    })

    if (!lesson) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Lesson not found in this course' } },
        { status: 404 }
      )
    }

    // Update lesson progress
    await prisma.lessonProgress.upsert({
      where: { enrollmentId_lessonId: { enrollmentId: enrollment.id, lessonId: validated.data.lessonId } },
      update: {
        completed: validated.data.completed,
        completedAt: validated.data.completed ? new Date() : null,
      },
      create: {
        enrollmentId: enrollment.id,
        lessonId: validated.data.lessonId,
        completed: validated.data.completed,
        completedAt: validated.data.completed ? new Date() : null,
      },
    })

    // Recalculate progress percentage
    const allLessons = await prisma.lesson.findMany({
      where: { section: { courseId: parsed.data.courseId } },
      select: { id: true },
    })

    const completedCount = await prisma.lessonProgress.count({
      where: { enrollmentId: enrollment.id, completed: true },
    })

    const totalLessons = allLessons.length
    const newProgress = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0

    // Update enrollment progress and status
    const updatedEnrollment = await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: {
        progress: newProgress,
        status: newProgress === 100 ? 'COMPLETED' : 'ACTIVE',
        completedAt: newProgress === 100 ? new Date() : null,
      },
    })

    revalidatePath('/dashboard')
    revalidatePath(`/courses/${enrollment.course.slug}`)
    revalidatePath(`/courses/${enrollment.course.slug}/learn`)

    return NextResponse.json({
      enrollment: {
        id: updatedEnrollment.id,
        courseId: updatedEnrollment.courseId,
        status: updatedEnrollment.status,
        progress: updatedEnrollment.progress,
        enrolledAt: updatedEnrollment.enrolledAt,
        completedAt: updatedEnrollment.completedAt,
      },
      stats: {
        completedLessons: completedCount,
        totalLessons,
        percentage: newProgress,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}