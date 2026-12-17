import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { internshipIdParamSchema, updateInternshipSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// GET /api/admin/internships/[id] - Admin internship detail
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = await params

    const parsed = internshipIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid internship ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const internship = await prisma.internship.findUnique({
      where: { id: parsed.data.id },
      include: {
        _count: { select: { applications: true } },
        applications: {
          select: {
            id: true,
            userId: true,
            status: true,
            submittedAt: true,
            user: {
              select: {
                id: true,
                email: true,
                profile: {
                  select: { fullName: true, avatarUrl: true },
                },
              },
            },
          },
          orderBy: { submittedAt: 'desc' },
          take: 50,
        },
      },
    })

    if (!internship) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Internship not found' } },
        { status: 404 }
      )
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
        applicationCount: internship._count.applications,
        applications: internship.applications,
        createdAt: internship.createdAt,
        updatedAt: internship.updatedAt,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// PATCH /api/admin/internships/[id] - Update internship
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = await params

    const idParsed = internshipIdParamSchema.safeParse({ id })
    if (!idParsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid internship ID', details: idParsed.error.flatten() } },
        { status: 400 }
      )
    }

    const body = await request.json()
    const parsed = updateInternshipSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Check internship exists
    const existing = await prisma.internship.findUnique({
      where: { id: idParsed.data.id },
    })

    if (!existing) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Internship not found' } },
        { status: 404 }
      )
    }

    // Prepare update data
    const updateData: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined) {
        updateData[key] = value === '' ? null : value
      }
    }

    const internship = await prisma.internship.update({
      where: { id: idParsed.data.id },
      data: updateData,
    })

    revalidatePath('/admin/internships')
    revalidatePath(`/admin/internships/${id}`)
    revalidatePath('/internships')
    revalidatePath(`/internships/${id}`)

    return NextResponse.json({ internship })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// DELETE /api/admin/internships/[id] - Delete internship (only if no applications)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = await params

    const parsed = internshipIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid internship ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Check internship exists and count applications
    const internship = await prisma.internship.findUnique({
      where: { id: parsed.data.id },
      include: { _count: { select: { applications: true } } },
    })

    if (!internship) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Internship not found' } },
        { status: 404 }
      )
    }

    if (internship._count.applications > 0) {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: 'Cannot delete internship with existing applications' } },
        { status: 409 }
      )
    }

    await prisma.internship.delete({
      where: { id: parsed.data.id },
    })

    revalidatePath('/admin/internships')
    revalidatePath('/internships')

    return NextResponse.json({ success: true })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}