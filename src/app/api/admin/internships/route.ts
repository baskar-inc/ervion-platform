import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { createInternshipSchema, internshipAdminQuerySchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// GET /api/admin/internships - List all internships (admin)
export async function GET(request: NextRequest) {
  try {
    await requireAdmin()
    const searchParams = request.nextUrl.searchParams
    const query = internshipAdminQuerySchema.parse({
      isPublished: searchParams.get('isPublished') || undefined,
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
    })

    const where: Record<string, unknown> = {}

    if (query.isPublished !== undefined) {
      where.isPublished = query.isPublished
    }

    const [internships, total] = await Promise.all([
      prisma.internship.findMany({
        where,
        include: {
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
      }),
      prisma.internship.count({ where }),
    ])

    return NextResponse.json({
      internships: internships.map(internship => ({
        id: internship.id,
        title: internship.title,
        companyName: internship.companyName,
        companyLogo: internship.companyLogo,
        location: internship.location,
        type: internship.type,
        duration: internship.duration,
        stipend: internship.stipend,
        description: internship.description,
        requirements: internship.requirements,
        applicationUrl: internship.applicationUrl,
        deadline: internship.deadline,
        isPublished: internship.isPublished,
        applicationCount: internship._count.applications,
        createdAt: internship.createdAt,
        updatedAt: internship.updatedAt,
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

// POST /api/admin/internships - Create internship (admin)
export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()

    const parsed = createInternshipSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const internship = await prisma.internship.create({
      data: {
        title: parsed.data.title,
        companyName: parsed.data.companyName,
        companyLogo: parsed.data.companyLogo || null,
        location: parsed.data.location,
        type: parsed.data.type,
        duration: parsed.data.duration,
        stipend: parsed.data.stipend || null,
        description: parsed.data.description,
        requirements: parsed.data.requirements,
        applicationUrl: parsed.data.applicationUrl || null,
        deadline: parsed.data.deadline || null,
        isPublished: parsed.data.isPublished,
      },
    })

    revalidatePath('/admin/internships')
    revalidatePath('/internships')

    return NextResponse.json({ internship }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}