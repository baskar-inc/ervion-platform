import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { adminCourseQuerySchema, createCourseSchema, adminCreateCourseSchema, bulkUpdateCourseStatusSchema } from '@/lib/validation'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { revalidatePath } from 'next/cache'

// GET /api/admin/content/courses - List all courses (admin)
export async function GET(request: NextRequest) {
  try {
    await requireAdmin()

    const searchParams = request.nextUrl.searchParams
    const query = adminCourseQuerySchema.parse({
      status: searchParams.get('status') || undefined,
      categoryId: searchParams.get('categoryId') || undefined,
      search: searchParams.get('search') || undefined,
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
    })

    const where: Record<string, unknown> = {}

    if (query.status) where.status = query.status
    if (query.categoryId) where.categoryId = query.categoryId
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { slug: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ]
    }

    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        include: {
          category: { select: { id: true, name: true } },
          _count: {
            select: { sections: true, enrollments: true },
          },
        },
        orderBy: { updatedAt: 'desc' },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
      }),
      prisma.course.count({ where }),
    ])

    return NextResponse.json({
      courses: courses.map(course => ({
        id: course.id,
        title: course.title,
        slug: course.slug,
        category: course.category,
        status: course.isPublished ? 'PUBLISHED' : 'DRAFT',
        thumbnailUrl: course.thumbnailUrl,
        _count: {
          sections: course._count.sections,
          enrollments: course._count.enrollments,
        },
        updatedAt: course.updatedAt,
        createdAt: course.createdAt,
      })),
      total,
      page: query.page,
      limit: query.limit,
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// POST /api/admin/content/courses - Create course (admin)
export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()

    const parsed = adminCreateCourseSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const course = await prisma.course.create({
      data: {
        title: parsed.data.title,
        slug: parsed.data.slug,
        description: parsed.data.description,
        categoryId: parsed.data.categoryId,
        level: parsed.data.level,
        thumbnailUrl: parsed.data.thumbnailUrl || null,
        isPublished: parsed.data.status === 'PUBLISHED',
      },
      include: {
        category: { select: { id: true, name: true } },
        _count: { select: { sections: true, enrollments: true } },
      },
    })

    revalidatePath('/admin/content/courses')
    revalidatePath('/courses')

    return NextResponse.json({ course }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// PATCH /api/admin/content/courses - Bulk update course status
export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin()

    const body = await request.json()
    const parsed = bulkUpdateCourseStatusSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const { courseIds, status } = parsed.data

    await prisma.course.updateMany({
      where: { id: { in: courseIds } },
      data: { isPublished: status === 'PUBLISHED' },
    })

    revalidatePath('/admin/content/courses')
    revalidatePath('/courses')

    return NextResponse.json({ success: true, updatedCount: courseIds.length })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}