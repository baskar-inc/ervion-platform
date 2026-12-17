'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { AppError } from '@/lib/errors'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'

// ============================================
// Types
// ============================================

export interface DashboardMetrics {
  totalUsers: number
  totalAdmins: number
  totalCourses: number
  totalInternships: number
  totalApplications: number
  totalCertificates: number
  totalEnrollments: number
  applicationsByStatus: Record<string, number>
}

export interface RecentActivity {
  users: Array<{
    id: string
    email: string
    fullName: string
    avatarUrl: string | null
    createdAt: Date
  }>
  courses: Array<{
    id: string
    title: string
    slug: string
    isPublished: boolean
    category: string
    enrollmentCount: number
    createdAt: Date
  }>
  applications: Array<{
    id: string
    status: string
    user: { id: string; email: string; fullName: string }
    internship: { id: string; title: string; companyName: string }
    submittedAt: Date
  }>
}

export interface DashboardResponse {
  metrics: DashboardMetrics
  recentActivity: RecentActivity
  timeRange: string
}

export interface AnalyticsParams {
  startDate?: string
  endDate?: string
  granularity?: 'day' | 'week' | 'month'
}

export interface EnrollmentTrendPoint {
  date: string
  count: number
}

export interface ApplicationFunnelPoint {
  status: string
  count: number
}

export interface TopCourse {
  id: string
  title: string
  slug: string
  category: string
  enrollmentCount: number
  isPublished: boolean
}

export interface TopInternship {
  id: string
  title: string
  companyName: string
  applicationCount: number
  isPublished: boolean
}

export interface AnalyticsResponse {
  enrollmentTrends: Record<string, number>
  applicationFunnel: ApplicationFunnelPoint[]
  certificateTrends: Record<string, number>
  userGrowth: Record<string, number>
  topCourses: TopCourse[]
  topInternships: TopInternship[]
  dateRange: { startDate: string; endDate: string }
  granularity: string
}

export interface AdminUser {
  id: string
  email: string
  role: 'STUDENT' | 'ADMIN'
  status: string
  profile: {
    fullName: string
    avatarUrl: string | null
  }
  counts: {
    enrollments: number
    applications: number
    certificates: number
  }
  createdAt: Date
}

export interface AdminUserListResponse {
  users: AdminUser[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface AdminUserDetail {
  id: string
  email: string
  emailConfirmedAt: Date | null
  role: 'STUDENT' | 'ADMIN'
  status: string
  profile: {
    fullName: string
    avatarUrl: string | null
    bio: string | null
    education: string | null
    skills: string[]
    timezone: string
  }
  counts: {
    enrollments: number
    applications: number
    certificates: number
  }
  enrollments: Array<{
    id: string
    status: string
    progress: number
    enrolledAt: Date
    completedAt: Date | null
    course: { id: string; title: string; slug: string; thumbnailUrl: string | null; isPublished: boolean }
  }>
  applications: Array<{
    id: string
    status: string
    coverLetter: string | null
    resumeUrl: string | null
    submittedAt: Date
    reviewedAt: Date | null
    internship: { id: string; title: string; companyName: string; companyLogo: string | null; location: string }
  }>
  certificates: Array<{
    id: string
    certificateNumber: string
    issuedAt: Date
    verifiedAt: Date | null
    issuedWithoutCourse: boolean
    course: { id: string; title: string; slug: string } | null
  }>
  createdAt: Date
  updatedAt: Date
}

// ============================================
// Helper: Build date filter
// ============================================

function buildDateWhere(dateFrom?: string, dateTo?: string): Record<string, unknown> {
  if (!dateFrom && !dateTo) return {}
  const where: Record<string, unknown> = {}
  if (dateFrom || dateTo) {
    where.createdAt = {}
    if (dateFrom) (where.createdAt as Record<string, Date>).gte = new Date(dateFrom)
    if (dateTo) (where.createdAt as Record<string, Date>).lte = new Date(dateTo)
  }
  return where
}

// ============================================
// Dashboard Actions
// ============================================

export async function getDashboardMetrics(timeRange: string = '30d'): Promise<DashboardResponse> {
  await requireAdmin()

  const now = new Date()
  let startDate: Date | null = null
  
  switch (timeRange) {
    case '7d':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      break
    case '30d':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      break
    case '90d':
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
      break
    case 'all':
    default:
      startDate = null
  }

  // Model-specific where clauses
  const profileWhere = startDate ? { createdAt: { gte: startDate } } : {}
  const courseWhere = startDate ? { createdAt: { gte: startDate } } : {}
  const internshipWhere = startDate ? { createdAt: { gte: startDate } } : {}
  const applicationWhere = startDate ? { submittedAt: { gte: startDate } } : {}
  const certificateWhere = startDate ? { issuedAt: { gte: startDate } } : {}
  const enrollmentWhere = startDate ? { createdAt: { gte: startDate } } : {}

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
    prisma.profile.count({ where: { role: 'STUDENT', ...profileWhere } }),
    prisma.profile.count({ where: { role: 'ADMIN', ...profileWhere } }),
    prisma.course.count({ where: courseWhere }),
    prisma.internship.count({ where: internshipWhere }),
    prisma.internshipApplication.count({ where: applicationWhere }),
    prisma.certificate.count({ where: certificateWhere }),
    prisma.enrollment.count({ where: { status: 'ACTIVE', ...enrollmentWhere } }),
    prisma.internshipApplication.groupBy({
      by: ['status'],
      where: applicationWhere,
      _count: { status: true },
    }),
    prisma.profile.findMany({
      where: { role: 'STUDENT', ...profileWhere },
      include: { user: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.course.findMany({
      where: courseWhere,
      include: { category: { select: { name: true } }, _count: { select: { enrollments: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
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

  const statusBreakdown: Record<string, number> = {}
  for (const app of applicationsByStatus) {
    statusBreakdown[app.status] = app._count.status
  }
  const allStatuses = ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'OFFERED', 'REJECTED', 'WITHDRAWN']
  for (const status of allStatuses) {
    if (!(status in statusBreakdown)) statusBreakdown[status] = 0
  }

  return {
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
  }
}

export async function getAnalyticsData(params: AnalyticsParams): Promise<AnalyticsResponse> {
  await requireAdmin()

  const startDate = params.startDate ? new Date(params.startDate) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
  const endDate = params.endDate ? new Date(params.endDate) : new Date()
  const granularity = params.granularity || 'day'

  const dateWhere = { gte: startDate, lte: endDate }

  const [enrollments, applicationFunnel, certificates, newUsers, topCourses, topInternships] = await Promise.all([
    prisma.enrollment.findMany({ where: { enrolledAt: dateWhere }, select: { enrolledAt: true } }),
    prisma.internshipApplication.groupBy({
      by: ['status'],
      where: { submittedAt: dateWhere },
      _count: { status: true },
    }),
    prisma.certificate.findMany({ where: { issuedAt: dateWhere }, select: { issuedAt: true } }),
    prisma.profile.findMany({ where: { createdAt: dateWhere, role: 'STUDENT' }, select: { createdAt: true } }),
    prisma.course.findMany({
      take: 10,
      include: { _count: { select: { enrollments: true } }, category: { select: { name: true } } },
      orderBy: { enrollments: { _count: 'desc' } },
    }),
    prisma.internship.findMany({
      take: 10,
      include: { _count: { select: { applications: true } } },
      orderBy: { applications: { _count: 'desc' } },
    }),
  ])

  function groupByTimeGranularity(dates: Date[], gran: string): Record<string, number> {
    const groups: Record<string, number> = {}
    for (const date of dates) {
      const d = new Date(date)
      let key: string
      if (gran === 'day') key = d.toISOString().split('T')[0]
      else if (gran === 'week') key = `${d.getFullYear()}-W${Math.ceil((d.getDate() + d.getDay()) / 7).toString().padStart(2, '0')}`
      else if (gran === 'month') key = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`
      else key = d.toISOString().split('T')[0]
      groups[key] = (groups[key] || 0) + 1
    }
    return groups
  }

  const funnelOrder = ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'OFFERED', 'REJECTED', 'WITHDRAWN']
  const funnelData = funnelOrder.map(status => {
    const found = applicationFunnel.find(f => f.status === status)
    return { status, count: found?._count.status || 0 }
  })

  return {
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
  }
}

// ============================================
// User Management Actions
// ============================================

export async function getAdminUsers(
  page: number = 1,
  limit: number = 20,
  filters: {
    role?: 'STUDENT' | 'ADMIN'
    search?: string
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
    dateFrom?: string
    dateTo?: string
  } = {}
): Promise<AdminUserListResponse> {
  await requireAdmin()

  const where: Record<string, unknown> = {}
  if (filters.role) where.role = filters.role
  if (filters.dateFrom || filters.dateTo) where.createdAt = buildDateWhere(filters.dateFrom, filters.dateTo)
  if (filters.search) {
    where.OR = [
      { fullName: { contains: filters.search, mode: 'insensitive' } },
      { user: { email: { contains: filters.search, mode: 'insensitive' } } },
    ]
  }

  const orderBy: Record<string, 'asc' | 'desc'> = {}
  const sortBy = filters.sortBy || 'createdAt'
  const sortOrder = filters.sortOrder || 'desc'
  if (['fullName', 'email', 'createdAt'].includes(sortBy)) {
    orderBy[sortBy === 'email' ? 'user' : sortBy] = sortOrder
  } else {
    orderBy.createdAt = 'desc'
  }

  const [profiles, total] = await Promise.all([
    prisma.profile.findMany({
      where,
      include: {
        user: { select: { email: true } },
      },
      orderBy,
      take: limit,
      skip: (page - 1) * limit,
    }),
    prisma.profile.count({ where }),
  ])

  // Get counts for each profile
  const userIds = profiles.map(p => p.id)
  const [enrollmentCounts, applicationCounts, certificateCounts] = await Promise.all([
    prisma.enrollment.groupBy({
      by: ['userId'],
      where: { userId: { in: userIds } },
      _count: { id: true },
    }),
    prisma.internshipApplication.groupBy({
      by: ['userId'],
      _count: { id: true },
    }),
    prisma.certificate.groupBy({
      by: ['userId'],
      _count: { id: true },
    }),
  ])

  // Convert groupBy results to maps for easy lookup
  const enrollmentCountMap = new Map(enrollmentCounts.map(e => [e.userId, e._count.id]))
  const applicationCountMap = new Map(applicationCounts.map(a => [a.userId, a._count.id]))
  const certificateCountMap = new Map(certificateCounts.map(c => [c.userId, c._count.id]))

  return {
    users: profiles.map(p => ({
      id: p.id,
      email: p.user.email,
      role: p.role,
      status: 'ACTIVE',
      profile: { fullName: p.fullName, avatarUrl: p.avatarUrl },
      counts: {
        enrollments: enrollmentCountMap.get(p.id) || 0,
        applications: applicationCountMap.get(p.id) || 0,
        certificates: certificateCountMap.get(p.id) || 0,
      },
      createdAt: p.createdAt,
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  }
}

export async function getAdminUserDetail(userId: string): Promise<AdminUserDetail> {
  await requireAdmin()

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      emailConfirmedAt: true,
      createdAt: true,
      updatedAt: true,
      profile: true,
      enrollments: {
        include: { course: { select: { id: true, title: true, slug: true, thumbnailUrl: true, isPublished: true } } },
        orderBy: { enrolledAt: 'desc' },
      },
      applications: {
        include: { internship: { select: { id: true, title: true, companyName: true, companyLogo: true, location: true } } },
        orderBy: { submittedAt: 'desc' },
      },
      certificates: {
        include: { course: { select: { id: true, title: true, slug: true } } },
        orderBy: { issuedAt: 'desc' },
      },
      _count: { select: { enrollments: true, applications: true, certificates: true } },
    },
  })

  if (!user) throw new AppError('NOT_FOUND', 'User not found', 404)

  const profile = user.profile

  if (!profile) throw new AppError('NOT_FOUND', 'User profile not found', 404)

  return {
    id: user.id,
    email: user.email,
    emailConfirmedAt: user.emailConfirmedAt,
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
      enrollments: user._count.enrollments,
      applications: user._count.applications,
      certificates: user._count.certificates,
    },
    enrollments: user.enrollments.map(e => ({
      id: e.id,
      status: e.status,
      progress: e.progress,
      enrolledAt: e.enrolledAt,
      completedAt: e.completedAt,
      course: e.course,
    })),
    applications: user.applications.map(a => ({
      id: a.id,
      status: a.status,
      coverLetter: a.coverLetter,
      resumeUrl: a.resumeUrl,
      submittedAt: a.submittedAt,
      reviewedAt: a.reviewedAt,
      internship: a.internship,
    })),
    certificates: user.certificates.map(c => ({
      id: c.id,
      certificateNumber: c.certificateNumber,
      issuedAt: c.issuedAt,
      verifiedAt: c.verifiedAt,
      issuedWithoutCourse: c.issuedWithoutCourse,
      course: c.course,
    })),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

export async function bulkUpdateUsers(
  userIds: string[],
  updates: { role?: 'STUDENT' | 'ADMIN'; status?: 'ACTIVE' | 'INACTIVE' }
): Promise<{ success: boolean; updatedCount: number }> {
  const { user } = await requireAdmin()

  if (updates.role === 'STUDENT' && userIds.includes(user.id)) {
    throw new AppError('FORBIDDEN', 'Cannot change your own role', 403)
  }

  const updateData: Record<string, unknown> = {}
  if (updates.role) updateData.role = updates.role

  await prisma.$transaction(async (tx) => {
    await tx.profile.updateMany({
      where: { id: { in: userIds } },
      data: updateData,
    })

    await tx.notification.createMany({
      data: userIds.map(targetUserId => ({
        userId: user.id,
        type: 'SYSTEM',
        title: 'Admin Action: User Role Update',
        message: `Updated role for user ${targetUserId} to ${updates.role}`,
        data: {
          action: 'USER_ROLE_UPDATE',
          adminId: user.id,
          targetUserId,
          newRole: updates.role,
          timestamp: new Date().toISOString(),
        },
      })),
    })
  })

  return { success: true, updatedCount: userIds.length }
}

export async function deleteAdminUser(userId: string): Promise<{ success: boolean }> {
  const { user } = await requireAdmin()

  if (userId === user.id) throw new AppError('FORBIDDEN', 'Cannot delete your own account', 403)

  // Check for active enrollments and pending applications
  const [activeEnrollments, pendingApplications] = await Promise.all([
    prisma.enrollment.count({
      where: { userId, status: 'ACTIVE' },
    }),
    prisma.internshipApplication.count({
      where: {
        userId,
        status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'OFFERED'] },
      },
    }),
  ])

  if (activeEnrollments > 0 || pendingApplications > 0) {
    throw new AppError('CONFLICT', 'Cannot delete user with active enrollments or pending applications', 409)
  }

  await prisma.$transaction(async (tx) => {
    await tx.lessonProgress.deleteMany({ where: { enrollment: { userId } } })
    await tx.enrollment.deleteMany({ where: { userId } })
    await tx.assessmentAttempt.deleteMany({ where: { userId } })
    await tx.certificate.deleteMany({ where: { userId } })
    await tx.internshipApplication.deleteMany({ where: { userId } })
    await tx.notification.deleteMany({ where: { userId } })
    await tx.profile.delete({ where: { id: userId } })
    await tx.user.delete({ where: { id: userId } })
  })

  return { success: true }
}

export async function generateImpersonationToken(targetUserId: string): Promise<{ token: string; expiresIn: number }> {
  const { user } = await requireAdmin()

  if (targetUserId === user.id) throw new AppError('FORBIDDEN', 'Cannot impersonate yourself', 403)

  const targetProfile = await prisma.profile.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true, userId: true },
  })

  if (!targetProfile) throw new AppError('NOT_FOUND', 'User not found', 404)
  if (targetProfile.role === 'ADMIN') throw new AppError('FORBIDDEN', 'Cannot impersonate another admin', 403)

  // Audit log
  await prisma.notification.create({
    data: {
      userId: user.id,
      type: 'SYSTEM',
      title: 'Admin Action: User Impersonation Started',
      message: `Admin ${user.email} started impersonation of user ${targetUserId}`,
      data: {
        action: 'USER_IMPERSONATION_START',
        adminId: user.id,
        adminEmail: user.email,
        targetUserId,
        timestamp: new Date().toISOString(),
      },
    },
  })

  // Generate token (in production, sign with secret)
  const payload = {
    adminId: user.id,
    targetUserId,
    type: 'impersonation',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 300,
  }

  return {
    token: Buffer.from(JSON.stringify(payload)).toString('base64'),
    expiresIn: 300,
  }
}

// ============================================
// Course Management Actions
// ============================================

export interface AdminCourseListItem {
  id: string
  title: string
  slug: string
  description: string
  thumbnailUrl: string | null
  level: string
  duration: number | null
  isPublished: boolean
  category: { id: string; name: string; slug: string }
  sectionCount: number
  lessonCount: number
  enrollmentCount: number
  createdAt: Date
  updatedAt: Date
}

export interface AdminCourseListResponse {
  courses: AdminCourseListItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export async function getAdminCourses(
  page: number = 1,
  limit: number = 20,
  filters: { categoryId?: string; level?: string; search?: string } = {}
): Promise<AdminCourseListResponse> {
  await requireAdmin()

  const where: Record<string, unknown> = {}
  if (filters.categoryId) where.categoryId = filters.categoryId
  if (filters.level) where.level = filters.level
  if (filters.search) {
    where.OR = [
      { title: { contains: filters.search, mode: 'insensitive' } },
      { description: { contains: filters.search, mode: 'insensitive' } },
      { slug: { contains: filters.search, mode: 'insensitive' } },
    ]
  }

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        _count: { select: { sections: true, enrollments: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      skip: (page - 1) * limit,
    }),
    prisma.course.count({ where }),
  ])

  // Get detailed section/lesson counts
  const coursesWithDetails = await Promise.all(
    courses.map(async (course) => {
      const sections = await prisma.section.findMany({
        where: { courseId: course.id },
        include: { _count: { select: { lessons: true } } },
        orderBy: { sortOrder: 'asc' },
      })
      return {
        id: course.id,
        title: course.title,
        slug: course.slug,
        description: course.description,
        thumbnailUrl: course.thumbnailUrl,
        level: course.level,
        duration: course.duration,
        isPublished: course.isPublished,
        category: course.category,
        sectionCount: sections.length,
        lessonCount: sections.reduce((sum, s) => sum + s._count.lessons, 0),
        enrollmentCount: course._count.enrollments,
        createdAt: course.createdAt,
        updatedAt: course.updatedAt,
      }
    })
  )

  return {
    courses: coursesWithDetails,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  }
}

export interface AdminCourseDetail {
  id: string
  title: string
  slug: string
  description: string
  thumbnailUrl: string | null
  level: string
  duration: number | null
  isPublished: boolean
  category: { id: string; name: string; slug: string }
  sections: Array<{
    id: string
    title: string
    description: string | null
    sortOrder: number
    lessons: Array<{
      id: string
      title: string
      content: string
      videoUrl: string | null
      videoProvider: string | null
      duration: number | null
      sortOrder: number
      isFree: boolean
    }>
  }>
  assessments: Array<{
    id: string
    title: string
    description: string | null
    type: string
    passingScore: number
    timeLimit: number | null
    sortOrder: number
    maxAttempts: number
  }>
  enrollmentCount: number
  createdAt: Date
  updatedAt: Date
}

export async function getAdminCourseDetail(courseId: string): Promise<AdminCourseDetail> {
  await requireAdmin()

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      sections: {
        include: { lessons: { orderBy: { sortOrder: 'asc' } } },
        orderBy: { sortOrder: 'asc' },
      },
      assessments: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { enrollments: true } },
    },
  })

  if (!course) throw new AppError('NOT_FOUND', 'Course not found', 404)

  return {
    id: course.id,
    title: course.title,
    slug: course.slug,
    description: course.description,
    thumbnailUrl: course.thumbnailUrl,
    level: course.level,
    duration: course.duration,
    isPublished: course.isPublished,
    category: course.category,
    sections: course.sections.map(s => ({
      id: s.id,
      title: s.title,
      description: s.description,
      sortOrder: s.sortOrder,
      lessons: s.lessons.map(l => ({
        id: l.id,
        title: l.title,
        content: l.content,
        videoUrl: l.videoUrl,
        videoProvider: l.videoProvider,
        duration: l.duration,
        sortOrder: l.sortOrder,
        isFree: l.isFree,
      })),
    })),
    assessments: course.assessments.map(a => ({
      id: a.id,
      title: a.title,
      description: a.description,
      type: a.type,
      passingScore: a.passingScore,
      timeLimit: a.timeLimit,
      sortOrder: a.sortOrder,
      maxAttempts: a.maxAttempts,
    })),
    enrollmentCount: course._count.enrollments,
    createdAt: course.createdAt,
    updatedAt: course.updatedAt,
  }
}

export async function createAdminCourse(data: {
  title: string
  slug: string
  description: string
  categoryId: string
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
  duration?: number
  thumbnailUrl?: string
  sections: Array<{
    title: string
    description?: string
    sortOrder: number
    lessons: Array<{
      title: string
      content: string
      videoUrl?: string
      videoProvider?: 'YOUTUBE' | 'VIMEO'
      duration?: number
      sortOrder: number
      isFree?: boolean
    }>
  }>
}): Promise<{ id: string }> {
  await requireAdmin()

  const existing = await prisma.course.findUnique({ where: { slug: data.slug } })
  if (existing) throw new AppError('CONFLICT', 'Course with this slug already exists', 409)

  const course = await prisma.$transaction(async (tx) => {
    const newCourse = await tx.course.create({
      data: {
        title: data.title,
        slug: data.slug,
        description: data.description,
        categoryId: data.categoryId,
        level: data.level,
        duration: data.duration,
        thumbnailUrl: data.thumbnailUrl || null,
        isPublished: false,
      },
    })

    for (let i = 0; i < data.sections.length; i++) {
      const sectionData = data.sections[i]
      const section = await tx.section.create({
        data: {
          courseId: newCourse.id,
          title: sectionData.title,
          description: sectionData.description,
          sortOrder: sectionData.sortOrder ?? i,
        },
      })

      for (let j = 0; j < sectionData.lessons.length; j++) {
        const lessonData = sectionData.lessons[j]
        await tx.lesson.create({
          data: {
            sectionId: section.id,
            title: lessonData.title,
            content: lessonData.content,
            videoUrl: lessonData.videoUrl || null,
            videoProvider: lessonData.videoProvider,
            duration: lessonData.duration,
            sortOrder: lessonData.sortOrder ?? j,
            isFree: lessonData.isFree ?? false,
          },
        })
      }
    }

    return newCourse
  })

  return { id: course.id }
}

export async function updateAdminCourse(
  courseId: string,
  data: {
    title?: string
    slug?: string
    description?: string
    categoryId?: string
    level?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
    duration?: number
    thumbnailUrl?: string
    status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
    sections?: Array<{
      id?: string
      title: string
      description?: string
      sortOrder: number
      lessons: Array<{
        id?: string
        title: string
        content: string
        videoUrl?: string
        videoProvider?: 'YOUTUBE' | 'VIMEO'
        duration?: number
        sortOrder: number
        isFree?: boolean
      }>
    }>
  }
): Promise<{ success: boolean }> {
  await requireAdmin()

  if (data.slug) {
    const existing = await prisma.course.findFirst({
      where: { slug: data.slug, NOT: { id: courseId } },
    })
    if (existing) throw new AppError('CONFLICT', 'Course with this slug already exists', 409)
  }

  const { sections, status, ...courseData } = data

  await prisma.$transaction(async (tx) => {
    const updateData: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(courseData)) {
      if (value !== undefined) updateData[key] = value === '' ? null : value
    }
    if (status !== undefined) updateData.isPublished = status === 'PUBLISHED'

    await tx.course.update({ where: { id: courseId }, data: updateData })

    if (sections !== undefined) {
      const existingSections = await tx.section.findMany({
        where: { courseId },
        include: { lessons: true },
      })
      const existingSectionIds = new Set(existingSections.map(s => s.id))
      const incomingSectionIds = new Set<string>()

      for (let i = 0; i < sections.length; i++) {
        const sectionData = sections[i]

        if (sectionData.id && existingSectionIds.has(sectionData.id)) {
          incomingSectionIds.add(sectionData.id)
          await tx.section.update({
            where: { id: sectionData.id },
            data: { title: sectionData.title, description: sectionData.description, sortOrder: sectionData.sortOrder ?? i },
          })

          const existingLessons = existingSections.find(s => s.id === sectionData.id)?.lessons || []
          const existingLessonIds = new Set(existingLessons.map(l => l.id))
          const incomingLessonIds = new Set<string>()

          for (let j = 0; j < sectionData.lessons.length; j++) {
            const lessonData = sectionData.lessons[j]
            if (lessonData.id && existingLessonIds.has(lessonData.id)) {
              incomingLessonIds.add(lessonData.id)
              await tx.lesson.update({
                where: { id: lessonData.id },
                data: {
                  title: lessonData.title,
                  content: lessonData.content,
                  videoUrl: lessonData.videoUrl || null,
                  videoProvider: lessonData.videoProvider,
                  duration: lessonData.duration,
                  sortOrder: lessonData.sortOrder ?? j,
                  isFree: lessonData.isFree ?? false,
                },
              })
            } else {
              await tx.lesson.create({
                data: {
                  sectionId: sectionData.id,
                  title: lessonData.title,
                  content: lessonData.content,
                  videoUrl: lessonData.videoUrl || null,
                  videoProvider: lessonData.videoProvider,
                  duration: lessonData.duration,
                  sortOrder: lessonData.sortOrder ?? j,
                  isFree: lessonData.isFree ?? false,
                },
              })
            }
          }

          for (const lesson of existingLessons) {
            if (!incomingLessonIds.has(lesson.id)) await tx.lesson.delete({ where: { id: lesson.id } })
          }
        } else {
          const newSection = await tx.section.create({
            data: { courseId, title: sectionData.title, description: sectionData.description, sortOrder: sectionData.sortOrder ?? i },
          })
          incomingSectionIds.add(newSection.id)

          for (let j = 0; j < sectionData.lessons.length; j++) {
            const lessonData = sectionData.lessons[j]
            await tx.lesson.create({
              data: {
                sectionId: newSection.id,
                title: lessonData.title,
                content: lessonData.content,
                videoUrl: lessonData.videoUrl || null,
                videoProvider: lessonData.videoProvider,
                duration: lessonData.duration,
                sortOrder: lessonData.sortOrder ?? j,
                isFree: lessonData.isFree ?? false,
              },
            })
          }
        }
      }

      for (const section of existingSections) {
        if (!incomingSectionIds.has(section.id)) await tx.section.delete({ where: { id: section.id } })
      }
    }
  })

  return { success: true }
}

export async function deleteAdminCourse(courseId: string): Promise<{ success: boolean }> {
  await requireAdmin()

  const activeEnrollments = await prisma.enrollment.count({
    where: { courseId, status: 'ACTIVE' },
  })
  if (activeEnrollments > 0) {
    throw new AppError('CONFLICT', 'Cannot delete course with active enrollments. Unpublish instead.', 409)
  }

  await prisma.course.delete({ where: { id: courseId } })
  return { success: true }
}

export async function reorderSections(courseId: string, sectionOrders: Array<{ id: string; sortOrder: number }>): Promise<{ success: boolean }> {
  await requireAdmin()

  await prisma.$transaction(async (tx) => {
    for (const { id, sortOrder } of sectionOrders) {
      await tx.section.update({
        where: { id, courseId },
        data: { sortOrder },
      })
    }
  })

  return { success: true }
}

export async function reorderLessons(lessonOrders: Array<{ id: string; sortOrder: number; sectionId: string }>): Promise<{ success: boolean }> {
  await requireAdmin()

  await prisma.$transaction(async (tx) => {
    for (const { id, sortOrder, sectionId } of lessonOrders) {
      await tx.lesson.update({
        where: { id, sectionId },
        data: { sortOrder },
      })
    }
  })

  return { success: true }
}