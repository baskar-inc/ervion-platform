import { NextRequest, NextResponse } from 'next/server'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { internshipIdParamSchema } from '@/lib/validation'
import { getCurrentUser } from '@/modules/auth/utils/requireAdmin'

// GET /api/internships/[id] - Internship detail (public if published, admin can see unpublished)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const parsed = internshipIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid internship ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const { user, profile } = await getCurrentUser()
    const isAdmin = profile?.role === 'ADMIN'

    // P1 FINDING-004: RLS-Enforced Queries
    // For non-admin users, only fetch published internships using findFirst with isPublished filter
    // This ensures database-level filtering rather than application-level check
    const internship = isAdmin
      ? await prisma.internship.findUnique({
          where: { id: parsed.data.id },
        })
      : await prisma.internship.findFirst({
          where: { id: parsed.data.id, isPublished: true },
        })

    if (!internship) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Internship not found' } },
        { status: 404 }
      )
    }

    // Check if user has already applied
    let hasApplied = false
    if (user) {
      const existingApplication = await prisma.internshipApplication.findUnique({
        where: { userId_internshipId: { userId: user.id, internshipId: internship.id } },
        select: { id: true, status: true },
      })
      hasApplied = !!existingApplication
    }

    return NextResponse.json({
      internship: {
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
        createdAt: internship.createdAt,
        updatedAt: internship.updatedAt,
        hasApplied,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}