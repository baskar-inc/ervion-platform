import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { adminCreateCourseSchema, courseQuerySchema } from '@/lib/validation'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { revalidatePath } from 'next/cache'

// GET /api/admin/courses - List all courses (admin) with filters
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminContent', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const searchParams = request.nextUrl.searchParams
    const query = courseQuerySchema.parse({
      categoryId: searchParams.get('categoryId') || undefined,
      level: searchParams.get('level') || undefined,
      search: searchParams.get('search') || undefined,
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
    })

    const where: Record<string, unknown> = {}

    if (query.categoryId) where.categoryId = query.categoryId
    if (query.level) where.level = query.level
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
        { slug: { contains: query.search, mode: 'insensitive' } },
      ]
    }

    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          _count: {
            select: {
              sections: true,
              enrollments: true,
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
      }),
      prisma.course.count({ where }),
    ])

    // Get section/lesson counts for each course
    const courseIds = courses.map(c => c.id)
    const sectionCounts = await prisma.section.groupBy({
      by: ['courseId'],
      where: { courseId: { in: courseIds } },
      _count: { id: true },
    })

    const lessonCounts = await prisma.lesson.count({
      where: { section: { courseId: { in: courseIds } } },
    })

    // More detailed counts per course
    const coursesWithDetails = await Promise.all(
      courses.map(async (course) => {
        const sections = await prisma.section.findMany({
          where: { courseId: course.id },
          include: {
            _count: { select: { lessons: true } },
          },
          orderBy: { sortOrder: 'asc' },
        })

        return {
          id: course.id,
          title: course.title,
          slug: course.slug,
          description: course.description,
          thumbnailUrl: course.thumbnailUrl,
          level: course.level,
          duration: course.duration,
          isPublished: course.isPublished,
          category: course.category,
          sectionCount: sections.length,
          lessonCount: sections.reduce((sum, s) => sum + s._count.lessons, 0),
          enrollmentCount: course._count.enrollments,
          createdAt: course.createdAt,
          updatedAt: course.updatedAt,
        }
      })
    )

    return NextResponse.json({
      courses: coursesWithDetails,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// POST /api/admin/courses - Create course with sections/lessons
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminContent', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const body = await request.json()
    const parsed = adminCreateCourseSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Check if slug already exists
    const existing = await prisma.course.findUnique({ where: { slug: parsed.data.slug } })
    if (existing) {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: 'Course with this slug already exists' } },
        { status: 409 }
      )
    }

    // Create course with sections and lessons in a transaction
    const course = await prisma.$transaction(async (tx) => {
      const newCourse = await tx.course.create({
        data: {
          title: parsed.data.title,
          slug: parsed.data.slug,
          description: parsed.data.description,
          categoryId: parsed.data.categoryId,
          level: parsed.data.level,
          duration: parsed.data.duration,
          thumbnailUrl: parsed.data.thumbnailUrl || null,
          isPublished: false,
        },
      })

      // Create sections and lessons
      for (let sectionIndex = 0; sectionIndex < parsed.data.sections.length; sectionIndex++) {
        const sectionData = parsed.data.sections[sectionIndex]
        const section = await tx.section.create({
          data: {
            courseId: newCourse.id,
            title: sectionData.title,
            description: sectionData.description,
            sortOrder: sectionData.sortOrder ?? sectionIndex,
          },
        })

        for (let lessonIndex = 0; lessonIndex < sectionData.lessons.length; lessonIndex++) {
          const lessonData = sectionData.lessons[lessonIndex]
          await tx.lesson.create({
            data: {
              sectionId: section.id,
              title: lessonData.title,
              content: lessonData.content,
              videoUrl: lessonData.videoUrl || null,
              videoProvider: lessonData.videoProvider,
              duration: lessonData.duration,
              sortOrder: lessonData.sortOrder ?? lessonIndex,
              isFree: lessonData.isFree ?? false,
            },
          })
        }
      }

      return newCourse
    })

    revalidatePath('/admin/courses')
    revalidatePath('/courses')

    return NextResponse.json({ course }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}