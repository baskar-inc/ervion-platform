import { NextRequest, NextResponse } from 'next/server'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { internshipQuerySchema } from '@/lib/validation'

// GET /api/internships - List published internships with filters
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const query = internshipQuerySchema.parse({
      location: searchParams.get('location') || undefined,
      type: searchParams.get('type') || undefined,
      skills: searchParams.get('skills') || undefined,
      search: searchParams.get('search') || undefined,
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
    })

    const where: Record<string, unknown> = {
      isPublished: true,
    }

    if (query.location) {
      where.location = { contains: query.location, mode: 'insensitive' }
    }

    if (query.type) {
      where.type = query.type
    }

    if (query.skills) {
      const skillArray = query.skills.split(',').map(s => s.trim()).filter(Boolean)
      if (skillArray.length > 0) {
        where.requirements = { hasSome: skillArray }
      }
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { companyName: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ]
    }

    // Exclude expired internships (deadline passed)
    where.deadline = { gte: new Date() }

    const [internships, total] = await Promise.all([
      prisma.internship.findMany({
        where,
        orderBy: { deadline: 'asc' },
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
        requirements: internship.requirements,
        deadline: internship.deadline,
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