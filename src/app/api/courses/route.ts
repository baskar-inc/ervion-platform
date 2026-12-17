import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { createCourseSchema, courseQuerySchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// GET /api/courses - List published courses (public)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const query = courseQuerySchema.parse({
      categoryId: searchParams.get('categoryId') || undefined,
      level: searchParams.get('level') || undefined,
      search: searchParams.get('search') || undefined,
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
    })

    const where: Record<string, unknown> = {
      isPublished: true,
    }

    if (query.categoryId) where.categoryId = query.categoryId
    if (query.level) where.level = query.level
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ]
    }

    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        include: {
          category: true,
          _count: { select: { enrollments: true } },
        },
        orderBy: { createdAt: 'desc' },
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
        description: course.description,
        thumbnailUrl: course.thumbnailUrl,
        level: course.level,
        duration: course.duration,
        category: course.category,
        enrollmentCount: course._count.enrollments,
        createdAt: course.createdAt,
        updatedAt: course.updatedAt,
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

// POST /api/courses - Create course (admin only)
export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    
    const parsed = createCourseSchema.safeParse(body)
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

    const course = await prisma.course.create({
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
      include: { category: true },
    })

    revalidatePath('/admin/courses')
    revalidatePath('/courses')

    return NextResponse.json({ course }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}