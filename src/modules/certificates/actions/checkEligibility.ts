'use server'

import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { prisma } from '@/lib/prisma'
import { generateCertificateNumber } from '@/lib/validation/certificate'
import { revalidatePath } from 'next/cache'

// MEDIUM-003: Remove userId parameter, always use authenticated user
export async function checkCertificateEligibility(courseId: string) {
  try {
    const { user } = await requireAuth()

    // Check enrollment
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId } },
      include: {
        course: {
          include: {
            assessments: {
              where: { type: { in: ['QUIZ', 'ASSIGNMENT', 'PROJECT'] } },
              include: {
                attempts: {
                  where: { userId: user.id },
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
      return { eligible: false, reason: 'Course not completed' }
    }

    // Check if all required assessments are passed
    const allAssessmentsPassed = enrollment.course.assessments.every(assessment => {
      const latestAttempt = assessment.attempts[0]
      if (!latestAttempt) return false
      return latestAttempt.status === 'PASSED'
    })

    if (!allAssessmentsPassed) {
      return { eligible: false, reason: 'Not all assessments passed' }
    }

    // Check if certificate already exists
    const existingCertificate = await prisma.certificate.findFirst({
      where: { userId: user.id, courseId },
    })

    if (existingCertificate) {
      return { eligible: false, reason: 'Certificate already issued', certificate: existingCertificate }
    }

    // Generate certificate number using centralized function
    const certificateNumber = generateCertificateNumber()

    // Create certificate with upsert to handle unique constraint (MEDIUM-001)
    try {
      const certificate = await prisma.certificate.upsert({
        where: {
          userId_courseId: { userId: user.id, courseId },
        },
        update: {},
        create: {
          userId: user.id,
          courseId,
          certificateNumber,
          issuedAt: new Date(),
          verifiedAt: new Date(),
          issuedWithoutCourse: false,
        },
      })

      // Create notification
      await prisma.notification.create({
        data: {
          userId: user.id,
          type: 'CERTIFICATE_ISSUED',
          title: 'Certificate Earned!',
          message: `You have earned a certificate for completing ${enrollment.course.title}`,
          data: { certificateId: certificate.id, certificateNumber },
        },
      })

      revalidatePath('/dashboard')
      revalidatePath(`/courses/${enrollment.course.slug}`)

      return { eligible: true, certificate }
    } catch (error) {
      // If upsert fails due to race condition, certificate already exists
      console.log('Certificate already exists for user/course')
      return { eligible: false, reason: 'Certificate already issued' }
    }
  } catch (error) {
    console.error('Certificate eligibility check failed:', error)
    throw error
  }
}

export async function checkAllUserCertificates(userId: string) {
  try {
    const { profile } = await requireAuth()
    const isAdmin = profile?.role === 'ADMIN'

    if (!isAdmin) {
      throw new Error('FORBIDDEN')
    }

    // Get all completed enrollments for user
    const enrollments = await prisma.enrollment.findMany({
      where: {
        userId,
        status: 'COMPLETED',
        progress: 100,
      },
      include: {
        course: {
          include: {
            assessments: {
              where: { type: { in: ['QUIZ', 'ASSIGNMENT', 'PROJECT'] } },
              include: {
                attempts: {
                  where: { userId },
                  orderBy: { startedAt: 'desc' },
                  take: 1,
                },
              },
            },
          },
        },
      },
    })

    const results = []

    for (const enrollment of enrollments) {
      const allAssessmentsPassed = enrollment.course.assessments.every(assessment => {
        const latestAttempt = assessment.attempts[0]
        if (!latestAttempt) return false
        return latestAttempt.status === 'PASSED'
      })

      if (!allAssessmentsPassed) {
        results.push({ courseId: enrollment.courseId, eligible: false, reason: 'Not all assessments passed' })
        continue
      }

      const existingCertificate = await prisma.certificate.findFirst({
        where: { userId, courseId: enrollment.courseId },
      })

      if (existingCertificate) {
        results.push({ courseId: enrollment.courseId, eligible: false, reason: 'Certificate already issued', certificate: existingCertificate })
        continue
      }

      // Use centralized certificate number generation
      const certificateNumber = generateCertificateNumber()

      // Create certificate with upsert to handle unique constraint
      try {
        const certificate = await prisma.certificate.upsert({
          where: {
            userId_courseId: { userId, courseId: enrollment.courseId },
          },
          update: {},
          create: {
            userId,
            courseId: enrollment.courseId,
            certificateNumber,
            issuedAt: new Date(),
            verifiedAt: new Date(),
            issuedWithoutCourse: false,
          },
        })

        await prisma.notification.create({
          data: {
            userId,
            type: 'CERTIFICATE_ISSUED',
            title: 'Certificate Earned!',
            message: `You have earned a certificate for completing ${enrollment.course.title}`,
            data: { certificateId: certificate.id, certificateNumber },
          },
        })

        results.push({ courseId: enrollment.courseId, eligible: true, certificate })
      } catch (error) {
        // If upsert fails due to race condition, certificate already exists
        console.log('Certificate already exists for user/course')
        results.push({ courseId: enrollment.courseId, eligible: false, reason: 'Certificate already issued' })
      }
    }

    revalidatePath('/dashboard')
    revalidatePath('/admin/certificates')

    return { results }
  } catch (error) {
    console.error('Bulk certificate eligibility check failed:', error)
    throw error
  }
}