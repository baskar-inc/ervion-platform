import { NextRequest, NextResponse } from 'next/server'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { certificateNumberParamSchema } from '@/lib/validation'

// GET /api/certificates/verify/[certificateNumber] - Public certificate verification
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ certificateNumber: string }> }
) {
  try {
    const { certificateNumber } = certificateNumberParamSchema.parse(await params)

    const certificate = await prisma.certificate.findUnique({
      where: { certificateNumber },
      include: {
        user: {
          select: { profile: { select: { fullName: true } } },
        },
        course: {
          select: { title: true },
        },
        issuedBy: {
          select: { profile: { select: { fullName: true } } },
        },
      },
    })

    if (!certificate) {
      return NextResponse.json({
        valid: false,
        certificate: null,
      })
    }

    // Certificate is valid if it has been verified (not revoked)
    const valid = certificate.verifiedAt !== null

    return NextResponse.json({
      valid,
      certificate: valid ? {
        number: certificate.certificateNumber,
        userName: certificate.user.profile?.fullName || 'Unknown User',
        courseTitle: certificate.course?.title || 'Standalone Certificate',
        issuedAt: certificate.issuedAt,
        issuedBy: certificate.issuedBy?.profile?.fullName || null,
      } : null,
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}