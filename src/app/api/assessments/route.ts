import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, requireAuth, getCurrentUser } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { createAssessmentSchema, assessmentQuerySchema, assessmentIdParamSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// GET /api/assessments - List assessments for a course
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const query = assessmentQuerySchema.parse({
      courseId: searchParams.get('courseId') || undefined,
      published: searchParams.get('published') || undefined,
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
    })

    if (!query.courseId) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'courseId is required' } },
        { status: 400 }
      )
    }

    // Check if user is admin to see draft assessments
    const { user } = await getCurrentUser()
    const isAdmin = user && (await prisma.user.findUnique({ where: { id: user.id }, include: { profile: true } }))?.profile?.role === 'ADMIN'

    const where: Record<string, unknown> = {
      courseId: query.courseId,
    }

    // If not admin and published filter is not explicitly false, only show published
    if (!isAdmin && query.published !== false) {
      // For non-admins, only show assessments for published courses
      where.course = { isPublished: true }
    }

    const [assessments, total] = await Promise.all([
      prisma.assessment.findMany({
        where,
        include: {
          _count: { select: { questions: true } },
        },
        orderBy: { sortOrder: 'asc' },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
      }),
      prisma.assessment.count({ where }),
    ])

    return NextResponse.json({
      assessments: assessments.map(assessment => ({
        id: assessment.id,
        courseId: assessment.courseId,
        title: assessment.title,
        description: assessment.description,
        type: assessment.type,
        passingScore: assessment.passingScore,
        timeLimit: assessment.timeLimit,
        sortOrder: assessment.sortOrder,
        questionCount: assessment._count.questions,
        createdAt: assessment.createdAt,
        updatedAt: assessment.updatedAt,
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

// POST /api/assessments - Create assessment (admin only)
export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()

    const parsed = createAssessmentSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Verify course exists
    const course = await prisma.course.findUnique({ where: { id: parsed.data.courseId } })
    if (!course) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Course not found' } },
        { status: 404 }
      )
    }

    const assessment = await prisma.assessment.create({
      data: {
        courseId: parsed.data.courseId,
        title: parsed.data.title,
        description: parsed.data.description,
        type: parsed.data.type,
        passingScore: parsed.data.passingScore,
        timeLimit: parsed.data.timeLimit,
        sortOrder: parsed.data.sortOrder,
      },
    })

    revalidatePath(`/admin/courses/${course.slug}/assessments`)
    revalidatePath(`/courses/${course.slug}`)

    return NextResponse.json({ assessment }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}