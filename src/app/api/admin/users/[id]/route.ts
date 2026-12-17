import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { userIdParamSchema, adminUserUpdateSchema } from '@/lib/validation'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { revalidatePath } from 'next/cache'

// GET /api/admin/users/[id] - Full user detail
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: adminUser } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminUsers', `admin:${adminUser.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const { id } = await params
    const parsed = userIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid user ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: parsed.data.id },
      select: {
        id: true,
        email: true,
        emailConfirmedAt: true,
        createdAt: true,
        updatedAt: true,
        profile: true,
        enrollments: {
          include: {
            course: { select: { id: true, title: true, slug: true, thumbnailUrl: true, isPublished: true } },
          },
          orderBy: { enrolledAt: 'desc' },
        },
        applications: {
          include: {
            internship: { select: { id: true, title: true, companyName: true, companyLogo: true, location: true } },
          },
          orderBy: { submittedAt: 'desc' },
        },
        certificates: {
          include: {
            course: { select: { id: true, title: true, slug: true } },
          },
          orderBy: { issuedAt: 'desc' },
        },
        _count: {
          select: { enrollments: true, applications: true, certificates: true },
        },
      },
    })

    if (!targetUser) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      )
    }

    const profile = targetUser.profile

    if (!profile) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'User profile not found' } },
        { status: 404 }
      )
    }

    // Audit log for admin PII access
    await prisma.notification.create({
      data: {
        userId: adminUser.id,
        type: 'SYSTEM',
        title: 'Admin Action: User Detail Accessed',
        message: `Accessed full user detail for ${targetUser.id} (PII accessed)`,
        data: {
          action: 'USER_DETAIL_ACCESS',
          adminId: adminUser.id,
          targetUserId: targetUser.id,
          fieldsAccessed: [
            'id', 'email', 'fullName', 'avatarUrl', 'bio', 'education', 'skills', 'role',
            'enrollments', 'applications', 'certificates',
          ],
          timestamp: new Date().toISOString(),
        },
      },
    })

    return NextResponse.json({
      user: {
        id: targetUser.id,
        email: targetUser.email,
        emailConfirmedAt: targetUser.emailConfirmedAt,
        role: profile.role,
        status: 'ACTIVE',
        profile: {
          fullName: profile.fullName,
          avatarUrl: profile.avatarUrl,
          bio: profile.bio,
          education: profile.education,
          skills: profile.skills,
          timezone: profile.timezone,
        },
        counts: {
          enrollments: targetUser._count?.enrollments || 0,
          applications: targetUser._count?.applications || 0,
          certificates: targetUser._count?.certificates || 0,
        },
        enrollments: targetUser.enrollments.map(e => ({
          id: e.id,
          status: e.status,
          progress: e.progress,
          enrolledAt: e.enrolledAt,
          completedAt: e.completedAt,
          course: e.course,
        })),
        applications: targetUser.applications.map(a => ({
          id: a.id,
          status: a.status,
          coverLetter: a.coverLetter,
          resumeUrl: a.resumeUrl,
          submittedAt: a.submittedAt,
          reviewedAt: a.reviewedAt,
          internship: a.internship,
        })),
        certificates: targetUser.certificates.map(c => ({
          id: c.id,
          certificateNumber: c.certificateNumber,
          issuedAt: c.issuedAt,
          verifiedAt: c.verifiedAt,
          issuedWithoutCourse: c.issuedWithoutCourse,
          course: c.course,
        })),
        createdAt: targetUser.createdAt,
        updatedAt: targetUser.updatedAt,
      },
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// PATCH /api/admin/users/[id] - Update individual user
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminUsers', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const { id } = await params
    const parsed = userIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid user ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const body = await request.json()
    const validated = adminUserUpdateSchema.safeParse(body)
    if (!validated.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: validated.error.flatten() } },
        { status: 400 }
      )
    }

    const { role, status, fullName, avatarUrl, bio, education, skills, timezone } = validated.data

    // Prevent admin from demoting themselves
    if (role === 'STUDENT' && parsed.data.id === user.id) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Cannot change your own role' } },
        { status: 403 }
      )
    }

    // Build update data for profile
    const profileUpdateData: Record<string, unknown> = {}
    if (role) profileUpdateData.role = role
    if (fullName !== undefined) profileUpdateData.fullName = fullName
    if (avatarUrl !== undefined) profileUpdateData.avatarUrl = avatarUrl
    if (bio !== undefined) profileUpdateData.bio = bio
    if (education !== undefined) profileUpdateData.education = education
    if (skills !== undefined) profileUpdateData.skills = skills
    if (timezone !== undefined) profileUpdateData.timezone = timezone

    await prisma.$transaction(async (tx) => {
      // Update profile
      if (Object.keys(profileUpdateData).length > 0) {
        await tx.profile.update({
          where: { id: parsed.data.id },
          data: profileUpdateData,
        })
      }

      // Note: status field doesn't exist on Profile model in current schema
      // This would need a schema migration to add suspendedAt or status field
      // For now, we'll log the status change intent
      if (status) {
        await tx.notification.create({
          data: {
            userId: user.id,
            type: 'SYSTEM',
            title: 'Admin Action: User Status Change Requested',
            message: `Status change requested for user ${parsed.data.id} to ${status}`,
            data: {
              action: 'USER_STATUS_CHANGE_REQUESTED',
              adminId: user.id,
              targetUserId: parsed.data.id,
              requestedStatus: status,
              timestamp: new Date().toISOString(),
            },
          },
        })
      }

      // Create audit notifications for role change
      if (role) {
        await tx.notification.create({
          data: {
            userId: user.id,
            type: 'SYSTEM',
            title: 'Admin Action: User Role Update',
            message: `Updated role for user ${parsed.data.id} to ${role}`,
            data: {
              action: 'USER_ROLE_UPDATE',
              adminId: user.id,
              targetUserId: parsed.data.id,
              newRole: role,
              timestamp: new Date().toISOString(),
            },
          },
        })
      }
    })

    revalidatePath('/admin/users')
    revalidatePath(`/admin/users/${parsed.data.id}`)

    return NextResponse.json({ success: true })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// DELETE /api/admin/users/[id] - Delete user
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminUsers', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const { id } = await params
    const parsed = userIdParamSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid user ID', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    // Prevent admin from deleting themselves
    if (parsed.data.id === user.id) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Cannot delete your own account' } },
        { status: 403 }
      )
    }

    const profile = await prisma.profile.findUnique({
      where: { id: parsed.data.id },
    })

    if (!profile) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      )
    }

    // Check for active enrollments and pending applications
    const [activeEnrollments, pendingApplications] = await Promise.all([
      prisma.enrollment.count({
        where: { userId: parsed.data.id, status: 'ACTIVE' },
      }),
      prisma.internshipApplication.count({
        where: {
          userId: parsed.data.id,
          status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'OFFERED'] },
        },
      }),
    ])

    if (!profile) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      )
    }

    // Check for active enrollments or pending applications
    if (activeEnrollments > 0 || pendingApplications > 0) {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: 'Cannot delete user with active enrollments or pending applications' } },
        { status: 409 }
      )
    }

    // Hard delete with cascade
    await prisma.$transaction(async (tx) => {
      await tx.lessonProgress.deleteMany({ where: { enrollment: { userId: parsed.data.id } } })
      await tx.enrollment.deleteMany({ where: { userId: parsed.data.id } })
      await tx.assessmentAttempt.deleteMany({ where: { userId: parsed.data.id } })
      await tx.certificate.deleteMany({ where: { userId: parsed.data.id } })
      await tx.internshipApplication.deleteMany({ where: { userId: parsed.data.id } })
      await tx.notification.deleteMany({ where: { userId: parsed.data.id } })
      await tx.profile.delete({ where: { id: parsed.data.id } })
      await tx.user.delete({ where: { id: parsed.data.id } })
    })

    revalidatePath('/admin/users')

    return NextResponse.json({ success: true })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}