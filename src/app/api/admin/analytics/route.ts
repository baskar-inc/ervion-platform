import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'

// GET /api/admin/analytics - Analytics data for charts
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminDashboard', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const searchParams = request.nextUrl.searchParams
    const startDateParam = searchParams.get('startDate')
    const endDateParam = searchParams.get('endDate')
    const granularity = searchParams.get('granularity') || 'day' // day, week, month

    const startDate = startDateParam ? new Date(startDateParam) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
    const endDate = endDateParam ? new Date(endDateParam) : new Date()

    const dateWhere = { gte: startDate, lte: endDate }

    // 1. Enrollment trends (daily/weekly/monthly)
    const enrollments = await prisma.enrollment.findMany({
      where: { enrolledAt: dateWhere },
      select: { enrolledAt: true },
    })

    // 2. Application funnel
    const applicationFunnel = await prisma.internshipApplication.groupBy({
      by: ['status'],
      where: { submittedAt: dateWhere },
      _count: { status: true },
    })

    // 3. Certificate issuance over time
    const certificates = await prisma.certificate.findMany({
      where: { issuedAt: dateWhere },
      select: { issuedAt: true },
    })

    // 4. Top courses by enrollment
    const topCourses = await prisma.course.findMany({
      take: 10,
      include: {
        _count: { select: { enrollments: true } },
        category: { select: { name: true } },
      },
      orderBy: { enrollments: { _count: 'desc' } },
    })

    // 5. Top internships by applications
    const topInternships = await prisma.internship.findMany({
      take: 10,
      include: {
        _count: { select: { applications: true } },
      },
      orderBy: { applications: { _count: 'desc' } },
    })

    // 6. User growth over time
    const newUsers = await prisma.profile.findMany({
      where: { createdAt: dateWhere, role: 'STUDENT' },
      select: { createdAt: true },
    })

    // Helper to group by time granularity
    const groupByTimeGranularity = (dates: Date[], granularity: string): Record<string, number> => {
      const groups: Record<string, number> = {}
      
      for (const date of dates) {
        let key: string
        const d = new Date(date)
        
        if (granularity === 'day') {
          key = d.toISOString().split('T')[0] // YYYY-MM-DD
        } else if (granularity === 'week') {
          const year = d.getFullYear()
          const week = Math.ceil((d.getDate() + d.getDay()) / 7)
          key = `${year}-W${week.toString().padStart(2, '0')}`
        } else if (granularity === 'month') {
          key = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`
        } else {
          key = d.toISOString().split('T')[0]
        }
        
        groups[key] = (groups[key] || 0) + 1
      }
      
      // Fill in missing dates with 0
      const sortedKeys = Object.keys(groups).sort()
      const filled: Record<string, number> = {}
      for (const key of sortedKeys) {
        filled[key] = groups[key]
      }
      return filled
    }

    // Format funnel data in workflow order
    const funnelOrder = ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'OFFERED', 'REJECTED', 'WITHDRAWN']
    const funnelData = funnelOrder.map(status => {
      const found = applicationFunnel.find(f => f.status === status)
      return { status, count: found?._count.status || 0 }
    })

    return NextResponse.json({
      enrollmentTrends: groupByTimeGranularity(enrollments.map(e => e.enrolledAt), granularity),
      applicationFunnel: funnelData,
      certificateTrends: groupByTimeGranularity(certificates.map(c => c.issuedAt), granularity),
      userGrowth: groupByTimeGranularity(newUsers.map(u => u.createdAt), granularity),
      topCourses: topCourses.map(c => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        category: c.category.name,
        enrollmentCount: c._count.enrollments,
        isPublished: c.isPublished,
      })),
      topInternships: topInternships.map(i => ({
        id: i.id,
        title: i.title,
        companyName: i.companyName,
        applicationCount: i._count.applications,
        isPublished: i.isPublished,
      })),
      dateRange: { startDate: startDate.toISOString(), endDate: endDate.toISOString() },
      granularity,
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}