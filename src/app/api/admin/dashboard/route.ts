import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'

// Time range helpers
function getDateRange(timeRange: string): Date | null {
  const now = new Date()
  switch (timeRange) {
    case '7d':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    case '30d':
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    case '90d':
      return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
    case 'all':
    default:
      return null
  }
}

// GET /api/admin/dashboard - Dashboard metrics
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminDashboard', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const searchParams = request.nextUrl.searchParams
    const timeRange = searchParams.get('timeRange') || '30d'
    const startDate = getDateRange(timeRange)

    // Model-specific where clauses
    const profileWhere = startDate ? { createdAt: { gte: startDate } } : {}
    const courseWhere = startDate ? { createdAt: { gte: startDate } } : {}
    const internshipWhere = startDate ? { createdAt: { gte: startDate } } : {}
    const applicationWhere = startDate ? { submittedAt: { gte: startDate } } : {}
    const certificateWhere = startDate ? { issuedAt: { gte: startDate } } : {}
    const enrollmentWhere = startDate ? { createdAt: { gte: startDate } } : {}

    // Fetch all metrics in parallel
    const [
      totalUsers,
      totalAdmins,
      totalCourses,
      totalInternships,
      totalApplications,
      totalCertificates,
      totalEnrollments,
      applicationsByStatus,
      recentUsers,
      recentCourses,
      recentApplications,
    ] = await Promise.all([
      // Total students
      prisma.profile.count({
        where: { role: 'STUDENT', ...profileWhere },
      }),
      // Total admins
      prisma.profile.count({
        where: { role: 'ADMIN', ...profileWhere },
      }),
      // Total courses (published + draft)
      prisma.course.count({ where: courseWhere }),
      // Total internships (published + draft)
      prisma.internship.count({ where: internshipWhere }),
      // Total applications
      prisma.internshipApplication.count({ where: applicationWhere }),
      // Total certificates issued
      prisma.certificate.count({ where: certificateWhere }),
      // Active enrollments
      prisma.enrollment.count({
        where: { status: 'ACTIVE', ...enrollmentWhere },
      }),
      // Applications by status breakdown
      prisma.internshipApplication.groupBy({
        by: ['status'],
        where: applicationWhere,
        _count: { status: true },
      }),
      // Recent 5 users
      prisma.profile.findMany({
        where: { role: 'STUDENT', ...profileWhere },
        include: {
          user: { select: { email: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      // Recent 5 courses
      prisma.course.findMany({
        where: courseWhere,
        include: {
          category: { select: { name: true } },
          _count: { select: { enrollments: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      // Recent 5 applications
      prisma.internshipApplication.findMany({
        where: applicationWhere,
        include: {
          user: { select: { id: true, email: true, profile: { select: { fullName: true } } } },
          internship: { select: { id: true, title: true, companyName: true } },
        },
        orderBy: { submittedAt: 'desc' },
        take: 5,
      }),
    ])

    // Format applications by status
    const statusBreakdown: Record<string, number> = {}
    for (const app of applicationsByStatus) {
      statusBreakdown[app.status] = app._count.status
    }

    // Ensure all statuses are represented
    const allStatuses = ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'OFFERED', 'REJECTED', 'WITHDRAWN']
    for (const status of allStatuses) {
      if (!(status in statusBreakdown)) {
        statusBreakdown[status] = 0
      }
    }

    return NextResponse.json({
      metrics: {
        totalUsers,
        totalAdmins,
        totalCourses,
        totalInternships,
        totalApplications,
        totalCertificates,
        totalEnrollments,
        applicationsByStatus: statusBreakdown,
      },
      recentActivity: {
        users: recentUsers.map(u => ({
          id: u.id,
          email: u.user.email,
          fullName: u.fullName,
          avatarUrl: u.avatarUrl,
          createdAt: u.createdAt,
        })),
        courses: recentCourses.map(c => ({
          id: c.id,
          title: c.title,
          slug: c.slug,
          isPublished: c.isPublished,
          category: c.category.name,
          enrollmentCount: c._count.enrollments,
          createdAt: c.createdAt,
        })),
        applications: recentApplications.map(a => ({
          id: a.id,
          status: a.status,
          user: {
            id: a.user.id,
            email: a.user.email,
            fullName: a.user.profile?.fullName || 'Unknown',
          },
          internship: a.internship,
          submittedAt: a.submittedAt,
        })),
      },
      timeRange,
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}