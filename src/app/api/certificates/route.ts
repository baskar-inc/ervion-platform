import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { issueCertificateSchema, certificateQuerySchema, generateCertificateNumber } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

// GET /api/certificates - List current user's certificates
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAuth()
    const searchParams = request.nextUrl.searchParams
    const query = certificateQuerySchema.parse({
      userId: searchParams.get('userId') || undefined,
      courseId: searchParams.get('courseId') || undefined,
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
    })

    // Non-admins can only see their own certificates
    const { profile } = await requireAuth()
    const isAdmin = profile?.role === 'ADMIN'
    const targetUserId = isAdmin && query.userId ? query.userId : user.id

    const where: Record<string, unknown> = {
      userId: targetUserId,
    }

    if (query.courseId) where.courseId = query.courseId

    const [certificates, total] = await Promise.all([
      prisma.certificate.findMany({
        where,
        include: {
          course: {
            select: { id: true, title: true, slug: true, thumbnailUrl: true },
          },
          issuedBy: {
            select: { id: true, profile: { select: { fullName: true } } },
          },
        },
        orderBy: { issuedAt: 'desc' },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
      }),
      prisma.certificate.count({ where }),
    ])

    return NextResponse.json({
      certificates: certificates.map(cert => ({
        id: cert.id,
        userId: cert.userId,
        courseId: cert.courseId,
        certificateNumber: cert.certificateNumber,
        issuedAt: cert.issuedAt,
        verifiedAt: cert.verifiedAt,
        issuedById: cert.issuedById,
        issuedWithoutCourse: cert.issuedWithoutCourse,
        course: cert.course,
        issuedBy: cert.issuedBy,
        verificationUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/certificates/verify/${cert.certificateNumber}`,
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

// POST /api/certificates - Issue certificate manually (admin only)
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAdmin()
    const body = await request.json()

    const parsed = issueCertificateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Validate user exists
    const targetUser = await prisma.user.findUnique({ where: { id: parsed.data.userId } })
    if (!targetUser) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      )
    }

    let course = null
    if (!parsed.data.issuedWithoutCourse) {
      if (!parsed.data.courseId) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Course ID is required when not issued without course' } },
          { status: 400 }
        )
      }

      course = await prisma.course.findUnique({ where: { id: parsed.data.courseId } })
      if (!course) {
        return NextResponse.json(
          { error: { code: 'NOT_FOUND', message: 'Course not found' } },
          { status: 404 }
        )
      }

      // Verify user completed course and passed assessments
      const enrollment = await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: parsed.data.userId, courseId: parsed.data.courseId } },
        include: {
          course: {
            include: {
              assessments: {
                where: { type: { in: ['QUIZ', 'ASSIGNMENT', 'PROJECT'] } },
                include: {
                  attempts: {
                    where: { userId: parsed.data.userId },
                    orderBy: { startedAt: 'desc' },
                    take: 1,
                  },
                },
              },
            },
          },
        },
      })

      if (!enrollment || enrollment.progress < 100 || enrollment.status !== 'COMPLETED') {
        return NextResponse.json(
          { error: { code: 'FORBIDDEN', message: 'User has not completed this course' } },
          { status: 403 }
        )
      }

      const allAssessmentsPassed = enrollment.course.assessments.every(assessment => {
        const latestAttempt = assessment.attempts[0]
        if (!latestAttempt) return false
        return latestAttempt.status === 'PASSED'
      })

      if (!allAssessmentsPassed) {
        return NextResponse.json(
          { error: { code: 'FORBIDDEN', message: 'User has not passed all required assessments' } },
          { status: 403 }
        )
      }
    }

    // Check for existing certificate
    const existing = await prisma.certificate.findFirst({
      where: {
        userId: parsed.data.userId,
        courseId: parsed.data.courseId || null,
      },
    })

    if (existing && !parsed.data.issuedWithoutCourse) {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: 'Certificate already exists for this user and course' } },
        { status: 409 }
      )
    }

    // Generate certificate number
    const certificateNumber = parsed.data.certificateNumber || generateCertificateNumber()

    // Check if custom certificate number is unique
    if (parsed.data.certificateNumber) {
      const certNumberExists = await prisma.certificate.findUnique({
        where: { certificateNumber: parsed.data.certificateNumber },
      })
      if (certNumberExists) {
        return NextResponse.json(
          { error: { code: 'CONFLICT', message: 'Certificate number already exists' } },
          { status: 409 }
        )
      }
    }

    const certificate = await prisma.certificate.create({
      data: {
        userId: parsed.data.userId,
        courseId: parsed.data.courseId || null,
        certificateNumber,
        issuedAt: new Date(),
        verifiedAt: new Date(),
        issuedById: user.id,
        issuedWithoutCourse: parsed.data.issuedWithoutCourse,
      },
      include: {
        course: { select: { id: true, title: true, slug: true } },
        issuedBy: { select: { id: true, profile: { select: { fullName: true } } } },
      },
    })

    // Create notification
    await prisma.notification.create({
      data: {
        userId: parsed.data.userId,
        type: 'CERTIFICATE_ISSUED',
        title: 'Certificate Issued',
        message: parsed.data.issuedWithoutCourse
          ? 'You have been issued a certificate'
          : `You have been issued a certificate for ${course?.title || 'the course'}`,
        data: { certificateId: certificate.id, certificateNumber },
      },
    })

    revalidatePath('/admin/certificates')
    revalidatePath('/dashboard')

    return NextResponse.json({
      certificate: {
        ...certificate,
        verificationUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/certificates/verify/${certificate.certificateNumber}`,
      },
    }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}