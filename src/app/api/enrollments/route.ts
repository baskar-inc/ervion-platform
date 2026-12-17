import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { enrollSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// GET /api/enrollments - Current user's enrollments
export async function GET() {
  try {
    const { user } = await requireAuth()

    const enrollments = await prisma.enrollment.findMany({
      where: { userId: user.id },
      include: {
        course: {
          include: {
            category: true,
            _count: { select: { enrollments: true } },
          },
        },
        lessonProgress: {
          select: { id: true, lessonId: true, completed: true, completedAt: true },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    })

    return NextResponse.json({
      enrollments: enrollments.map(enrollment => ({
        id: enrollment.id,
        courseId: enrollment.courseId,
        status: enrollment.status,
        progress: enrollment.progress,
        enrolledAt: enrollment.enrolledAt,
        completedAt: enrollment.completedAt,
        course: {
          id: enrollment.course.id,
          title: enrollment.course.title,
          slug: enrollment.course.slug,
          thumbnailUrl: enrollment.course.thumbnailUrl,
          level: enrollment.course.level,
          duration: enrollment.course.duration,
          category: enrollment.course.category,
          enrollmentCount: enrollment.course._count.enrollments,
        },
        lessonProgress: enrollment.lessonProgress.map(lp => ({
          id: lp.id,
          lessonId: lp.lessonId,
          completed: lp.completed,
          completedAt: lp.completedAt,
        })),
      })),
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// POST /api/enrollments - Enroll in course
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth()
    const body = await request.json()
    
    const parsed = enrollSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Check if course exists and is published
    const course = await prisma.course.findUnique({
      where: { id: parsed.data.courseId },
      include: { sections: { include: { lessons: { select: { id: true } } } } },
    })

    if (!course) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Course not found' } },
        { status: 404 }
      )
    }

    if (!course.isPublished) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Course is not available for enrollment' } },
        { status: 403 }
      )
    }

    // Check if already enrolled
    const existing = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: parsed.data.courseId } },
    })

    if (existing) {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: 'Already enrolled in this course' } },
        { status: 409 }
      )
    }

    // Create enrollment with lesson progress records in a transaction
    const enrollment = await prisma.$transaction(async (tx) => {
      // Create enrollment
      const newEnrollment = await tx.enrollment.create({
        data: {
          userId: user.id,
          courseId: parsed.data.courseId,
          status: 'ACTIVE',
        },
      })

      // Create lesson progress records for all lessons in the course
      const lessonIds = course.sections.flatMap(section => section.lessons.map(l => l.id))
      
      if (lessonIds.length > 0) {
        await tx.lessonProgress.createMany({
          data: lessonIds.map(lessonId => ({
            enrollmentId: newEnrollment.id,
            lessonId,
          })),
          skipDuplicates: true,
        })
      }

      return newEnrollment
    })

    revalidatePath('/dashboard')
    revalidatePath(`/courses/${course.slug}`)

    return NextResponse.json({
      enrollment: {
        id: enrollment.id,
        courseId: enrollment.courseId,
        status: enrollment.status,
        progress: enrollment.progress,
        enrolledAt: enrollment.enrolledAt,
      },
    }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}