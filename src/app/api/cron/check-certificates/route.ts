import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateCertificateNumber } from '@/lib/validation/certificate'

// Mark as dynamic since we use request.headers
export const dynamic = 'force-dynamic'

// GET /api/cron/check-certificates - Cron job to check certificate eligibility for all users
// Secured with CRON_SECRET header
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const cronSecret = request.headers.get('Authorization')
    if (cronSecret !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Invalid cron secret' } },
        { status: 403 }
      )
    }

    // Find all enrollments that are completed but don't have certificates
    const enrollments = await prisma.enrollment.findMany({
      where: {
        status: 'COMPLETED',
        progress: 100,
        course: {
          assessments: {
            some: { type: { in: ['QUIZ', 'ASSIGNMENT', 'PROJECT'] } },
          },
        },
      },
      include: {
        user: { select: { id: true } },
        course: {
          include: {
            assessments: {
              where: { type: { in: ['QUIZ', 'ASSIGNMENT', 'PROJECT'] } },
              include: {
                questions: { select: { id: true } },
              },
            },
          },
        },
      },
    })

    let certificatesIssued = 0
    const errors: string[] = []

    for (const enrollment of enrollments) {
      try {
        // Check if user already has certificate for this course
        const existingCert = await prisma.certificate.findFirst({
          where: { userId: enrollment.userId, courseId: enrollment.courseId },
        })

        if (existingCert) {
          continue
        }

        // MEDIUM-002: Fetch user-specific attempts for each assessment
        const assessmentIds = enrollment.course.assessments.map(a => a.id)
        const userAttempts = await prisma.assessmentAttempt.findMany({
          where: {
            userId: enrollment.userId,
            assessmentId: { in: assessmentIds },
          },
          orderBy: { startedAt: 'desc' },
          distinct: ['assessmentId'],
        })

        // Create a map of assessmentId -> latest attempt
        const latestAttemptsMap = new Map(userAttempts.map(a => [a.assessmentId, a]))

        // Check if all assessments are passed for THIS user
        const allAssessmentsPassed = enrollment.course.assessments.every(assessment => {
          const latestAttempt = latestAttemptsMap.get(assessment.id)
          if (!latestAttempt) return false
          return latestAttempt.status === 'PASSED'
        })

        if (!allAssessmentsPassed) {
          continue
        }

        // Generate certificate number using centralized function
        const certificateNumber = generateCertificateNumber()

        // Create certificate with upsert to handle unique constraint (MEDIUM-001)
        try {
          const certificate = await prisma.certificate.upsert({
            where: {
              userId_courseId: { userId: enrollment.userId, courseId: enrollment.courseId },
            },
            update: {},
            create: {
              userId: enrollment.userId,
              courseId: enrollment.courseId,
              certificateNumber,
              issuedAt: new Date(),
              verifiedAt: new Date(),
              issuedWithoutCourse: false,
            },
          })

          // Create notification
          await prisma.notification.create({
            data: {
              userId: enrollment.userId,
              type: 'CERTIFICATE_ISSUED',
              title: 'Certificate Earned!',
              message: `You have earned a certificate for completing ${enrollment.course.title}`,
              data: { certificateId: certificate.id, certificateNumber },
            },
          })

          certificatesIssued++
        } catch (error) {
          // If upsert fails due to race condition, certificate already exists
          console.log('Certificate already exists for user/course')
        }
      } catch (error) {
        errors.push(`Failed for enrollment ${enrollment.id}: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    return NextResponse.json({
      success: true,
      certificatesIssued,
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error) {
    console.error('Cron certificate check failed:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Cron job failed' } },
      { status: 500 }
    )
  }
}