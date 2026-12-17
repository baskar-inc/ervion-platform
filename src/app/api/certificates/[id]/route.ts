import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, requireAdmin, getCurrentUser } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { certificateIdParamSchema, updateCertificateSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// GET /api/certificates/[id] - Certificate detail
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user, profile } = await getCurrentUser()
    const { id } = certificateIdParamSchema.parse(await params)
    const isAdmin = profile?.role === 'ADMIN'

    const certificate = await prisma.certificate.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, email: true, profile: { select: { fullName: true, avatarUrl: true } } },
        },
        course: { select: { id: true, title: true, slug: true, thumbnailUrl: true } },
        issuedBy: {
          select: { id: true, profile: { select: { fullName: true } } },
        },
      },
    })

    if (!certificate) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Certificate not found' } },
        { status: 404 }
      )
    }

    // Authorization: owner, admin, or public if verified
    const isOwner = user?.id === certificate.userId
    if (!isOwner && !isAdmin && !certificate.verifiedAt) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Not authorized to view this certificate' } },
        { status: 403 }
      )
    }

    return NextResponse.json({
      certificate: {
        id: certificate.id,
        userId: certificate.userId,
        courseId: certificate.courseId,
        certificateNumber: certificate.certificateNumber,
        issuedAt: certificate.issuedAt,
        verifiedAt: certificate.verifiedAt,
        issuedById: certificate.issuedById,
        issuedWithoutCourse: certificate.issuedWithoutCourse,
        user: certificate.user,
        course: certificate.course,
        issuedBy: certificate.issuedBy,
        verificationUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/certificates/verify/${certificate.certificateNumber}`,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// PATCH /api/certificates/[id] - Update/revoke certificate (admin only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = certificateIdParamSchema.parse(await params)
    const body = await request.json()

    const parsed = updateCertificateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const certificate = await prisma.certificate.findUnique({ where: { id } })
    if (!certificate) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Certificate not found' } },
        { status: 404 }
      )
    }

    const updateData: Record<string, unknown> = {}
    if (parsed.data.verifiedAt !== undefined) {
      updateData.verifiedAt = parsed.data.verifiedAt
    }
    if (parsed.data.revoked !== undefined) {
      if (parsed.data.revoked) {
        updateData.verifiedAt = null
      } else {
        updateData.verifiedAt = new Date()
      }
    }

    const updated = await prisma.certificate.update({
      where: { id },
      data: updateData,
      include: {
        user: { select: { id: true, email: true, profile: { select: { fullName: true } } } },
        course: { select: { id: true, title: true, slug: true } },
      },
    })

    // Notify user if revoked
    if (parsed.data.revoked === true) {
      await prisma.notification.create({
        data: {
          userId: certificate.userId,
          type: 'SYSTEM',
          title: 'Certificate Revoked',
          message: `Your certificate ${certificate.certificateNumber} has been revoked`,
          data: { certificateId: certificate.id },
        },
      })
    }

    revalidatePath('/admin/certificates')
    revalidatePath('/dashboard')

    return NextResponse.json({
      certificate: {
        ...updated,
        verificationUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/certificates/verify/${updated.certificateNumber}`,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}