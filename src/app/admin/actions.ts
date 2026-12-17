'use server'

import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { prisma } from '@/lib/prisma'
import { CourseLevel } from '@prisma/client'
import { handleError } from '@/lib/errors'

interface DashboardMetrics {
  totalStudents: number
  totalCourses: number
  totalInternships: number
  totalApplications: number
  trends: {
    students: number
    courses: number
    internships: number
    applications: number
  }
}

interface EnrollmentTrend {
  date: string
  enrollments: number
  completions: number
}

interface ApplicationFunnel {
  status: string
  count: number
  label: string
}

interface TopPerformer {
  id: string
  name: string
  email: string
  count: number
  avatarUrl?: string | null
}

interface DetailedAnalytics {
  enrollmentTrends: EnrollmentTrend[]
  applicationFunnel: ApplicationFunnel[]
  topStudents: TopPerformer[]
  topCourses: TopPerformer[]
  topInternships: TopPerformer[]
}

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  try {
    await requireAdmin()

    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)

    const [
      totalStudents,
      totalCourses,
      totalInternships,
      totalApplications,
      studentsLast30Days,
      studentsPrev30Days,
      coursesLast30Days,
      coursesPrev30Days,
      internshipsLast30Days,
      internshipsPrev30Days,
      applicationsLast30Days,
      applicationsPrev30Days,
    ] = await Promise.all([
      prisma.profile.count({ where: { role: 'STUDENT' } }),
      prisma.course.count(),
      prisma.internship.count(),
      prisma.internshipApplication.count(),
      prisma.profile.count({
        where: { role: 'STUDENT', createdAt: { gte: thirtyDaysAgo } },
      }),
      prisma.profile.count({
        where: { role: 'STUDENT', createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } },
      }),
      prisma.course.count({
        where: { createdAt: { gte: thirtyDaysAgo } },
      }),
      prisma.course.count({
        where: { createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } },
      }),
      prisma.internship.count({
        where: { createdAt: { gte: thirtyDaysAgo } },
      }),
      prisma.internship.count({
        where: { createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } },
      }),
      prisma.internshipApplication.count({
        where: { submittedAt: { gte: thirtyDaysAgo } },
      }),
      prisma.internshipApplication.count({
        where: { submittedAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } },
      }),
    ])

    const calculateTrend = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? 100 : 0
      return ((current - previous) / previous) * 100
    }

    return {
      totalStudents,
      totalCourses,
      totalInternships,
      totalApplications,
      trends: {
        students: calculateTrend(studentsLast30Days, studentsPrev30Days),
        courses: calculateTrend(coursesLast30Days, coursesPrev30Days),
        internships: calculateTrend(internshipsLast30Days, internshipsPrev30Days),
        applications: calculateTrend(applicationsLast30Days, applicationsPrev30Days),
      },
    }
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    throw new Error(message)
  }
}

export async function getEnrollmentTrends(days = 30): Promise<EnrollmentTrend[]> {
  try {
    await requireAdmin()

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    startDate.setHours(0, 0, 0, 0)

    const enrollments = await prisma.enrollment.findMany({
      where: {
        enrolledAt: { gte: startDate },
      },
      select: {
        enrolledAt: true,
        status: true,
      },
      orderBy: { enrolledAt: 'asc' },
    })

    // Group by date
    const grouped = new Map<string, { enrollments: number; completions: number }>()

    for (let i = 0; i < days; i++) {
      const date = new Date(startDate)
      date.setDate(date.getDate() + i)
      const dateStr = date.toISOString().split('T')[0]
      grouped.set(dateStr, { enrollments: 0, completions: 0 })
    }

    for (const enrollment of enrollments) {
      const dateStr = enrollment.enrolledAt.toISOString().split('T')[0]
      const existing = grouped.get(dateStr) || { enrollments: 0, completions: 0 }
      existing.enrollments += 1
      if (enrollment.status === 'COMPLETED') {
        existing.completions += 1
      }
      grouped.set(dateStr, existing)
    }

    return Array.from(grouped.entries()).map(([date, data]) => ({
      date,
      enrollments: data.enrollments,
      completions: data.completions,
    }))
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function getApplicationFunnel(): Promise<ApplicationFunnel[]> {
  try {
    await requireAdmin()

    const statuses = [
      { status: 'SUBMITTED', label: 'Submitted' },
      { status: 'UNDER_REVIEW', label: 'Under Review' },
      { status: 'SHORTLISTED', label: 'Shortlisted' },
      { status: 'INTERVIEW_SCHEDULED', label: 'Interview Scheduled' },
      { status: 'OFFERED', label: 'Offered' },
      { status: 'REJECTED', label: 'Rejected' },
      { status: 'WITHDRAWN', label: 'Withdrawn' },
    ]

    const counts = await Promise.all(
      statuses.map(({ status }) =>
        prisma.internshipApplication.count({ where: { status: status as any } })
      )
    )

    return statuses.map(({ status, label }, index) => ({
      status,
      label,
      count: counts[index],
    }))
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function getTopPerformers(limit = 10): Promise<{
  topStudents: TopPerformer[]
  topCourses: TopPerformer[]
  topInternships: TopPerformer[]
}> {
  try {
    await requireAdmin()

    // Top students by enrollments
    const topStudents = await prisma.user.findMany({
      where: { profile: { role: 'STUDENT' } },
      include: {
        profile: { select: { fullName: true, avatarUrl: true } },
        _count: { select: { enrollments: true, certificates: true } },
      },
      orderBy: { enrollments: { _count: 'desc' } },
      take: limit,
    })

    // Top courses by enrollments
    const topCourses = await prisma.course.findMany({
      include: {
        _count: { select: { enrollments: true } },
      },
      orderBy: { enrollments: { _count: 'desc' } },
      take: limit,
    })

    // Top internships by applications
    const topInternships = await prisma.internship.findMany({
      include: {
        _count: { select: { applications: true } },
      },
      orderBy: { applications: { _count: 'desc' } },
      take: limit,
    })

    return {
      topStudents: topStudents.map((s) => ({
        id: s.id,
        name: s.profile?.fullName || 'Unknown',
        email: s.email,
        count: s._count.enrollments + s._count.certificates,
        avatarUrl: s.profile?.avatarUrl,
      })),
      topCourses: topCourses.map((c) => ({
        id: c.id,
        name: c.title,
        email: '',
        count: c._count.enrollments,
      })),
      topInternships: topInternships.map((i) => ({
        id: i.id,
        name: i.title,
        email: '',
        count: i._count.applications,
      })),
    }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function getDetailedAnalytics(
  days = 30,
  granularity: 'day' | 'week' | 'month' = 'day'
): Promise<DetailedAnalytics> {
  try {
    await requireAdmin()

    const [enrollmentTrends, applicationFunnel, topPerformers] = await Promise.all([
      getEnrollmentTrends(days),
      getApplicationFunnel(),
      getTopPerformers(5),
    ])

    return {
      enrollmentTrends,
      applicationFunnel,
      topStudents: topPerformers.topStudents,
      topCourses: topPerformers.topCourses,
      topInternships: topPerformers.topInternships,
    }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

// User Management Actions
export interface AdminUser {
  id: string
  email: string
  role: 'STUDENT' | 'ADMIN'
  status: 'ACTIVE' | 'SUSPENDED'
  fullName: string | null
  avatarUrl: string | null
  createdAt: Date
  _count: {
    enrollments: number
    applications: number
    certificates: number
  }
}

export interface UsersResponse {
  users: AdminUser[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export async function getUsers(
  page = 1,
  limit = 20,
  filters: {
    role?: 'STUDENT' | 'ADMIN'
    status?: 'ACTIVE' | 'SUSPENDED'
    search?: string
    dateFrom?: string
    dateTo?: string
  } = {}
): Promise<UsersResponse> {
  try {
    await requireAdmin()

    const where: Record<string, unknown> = {}

    if (filters.role) where.role = filters.role
    if (filters.status === 'ACTIVE') where.suspendedAt = null
    if (filters.status === 'SUSPENDED') where.suspendedAt = { not: null }
    if (filters.search) {
      where.OR = [
        { email: { contains: filters.search, mode: 'insensitive' } },
        { profile: { fullName: { contains: filters.search, mode: 'insensitive' } } },
      ]
    }
    if (filters.dateFrom || filters.dateTo) {
      where.createdAt = {}
      if (filters.dateFrom) (where.createdAt as Record<string, unknown>).gte = new Date(filters.dateFrom)
      if (filters.dateTo) (where.createdAt as Record<string, unknown>).lte = new Date(filters.dateTo)
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          profile: { select: { fullName: true, avatarUrl: true, role: true } },
          _count: {
            select: { enrollments: true, applications: true, certificates: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: (page - 1) * limit,
      }),
      prisma.user.count({ where }),
    ])

    return {
      users: users.map((u: any) => ({
        id: u.id,
        email: u.email,
        role: u.profile?.role ?? 'STUDENT',
        status: u.suspendedAt ? 'SUSPENDED' : 'ACTIVE',
        fullName: u.profile?.fullName ?? null,
        avatarUrl: u.profile?.avatarUrl ?? null,
        createdAt: u.createdAt,
        _count: {
          enrollments: u._count.enrollments,
          applications: u._count.applications,
          certificates: u._count.certificates,
        },
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function updateUserRole(userId: string, role: 'STUDENT' | 'ADMIN') {
  try {
    await requireAdmin()
    await prisma.profile.update({ where: { userId }, data: { role } })
    return { success: true }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function updateUserStatus(userId: string, status: 'ACTIVE' | 'SUSPENDED') {
  try {
    await requireAdmin()
    await (prisma.user as any).update({
      where: { id: userId },
      data: { suspendedAt: status === 'SUSPENDED' ? new Date() : null },
    })
    return { success: true }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function deleteUser(userId: string) {
  try {
    await requireAdmin()
    await prisma.user.delete({ where: { id: userId } })
    return { success: true }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

// Course Management Actions
export interface AdminCourse {
  id: string
  title: string
  slug: string
  category: { id: string; name: string } | null
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  thumbnailUrl: string | null
  _count: {
    sections: number
    enrollments: number
  }
  updatedAt: Date
  createdAt: Date
}

export interface CoursesResponse {
  courses: AdminCourse[]
  total: number
  page: number
  limit: number
}

export async function getAdminCourses(
  page = 1,
  limit = 20,
  filters: {
    status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
    categoryId?: string
    search?: string
  } = {}
): Promise<CoursesResponse> {
  try {
    await requireAdmin()

    const where: Record<string, unknown> = {}

    if (filters.status) where.status = filters.status
    if (filters.categoryId) where.categoryId = filters.categoryId
    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { slug: { contains: filters.search, mode: 'insensitive' } },
      ]
    }

    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        include: {
          category: { select: { id: true, name: true } },
          _count: {
            select: { sections: true, enrollments: true },
          },
        },
        orderBy: { updatedAt: 'desc' },
        take: limit,
        skip: (page - 1) * limit,
      }),
      prisma.course.count({ where }),
    ])

    return {
      courses: courses.map((c) => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        category: c.category,
        status: c.isPublished ? 'PUBLISHED' : 'DRAFT',
        thumbnailUrl: c.thumbnailUrl,
        _count: {
          sections: c._count.sections,
          enrollments: c._count.enrollments,
        },
        updatedAt: c.updatedAt,
        createdAt: c.createdAt,
      })),
      total,
      page,
      limit,
    }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function getAdminCourseDetail(courseId: string) {
  try {
    await requireAdmin()

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        category: true,
        sections: {
          include: {
            lessons: true,
          },
          orderBy: { sortOrder: 'asc' },
        },
      },
    })

    if (!course) throw new Error('Course not found')

    return course
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function createCourse(data: {
  title: string
  slug: string
  description: string
  categoryId: string
  level: CourseLevel
  thumbnailUrl?: string
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
}) {
  try {
    await requireAdmin()
    const course = await prisma.course.create({ data })
    return course
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function updateCourse(courseId: string, data: Partial<{
  title: string
  slug: string
  description: string
  categoryId: string
  level: string
  thumbnailUrl: string
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
}>) {
  try {
    await requireAdmin()
    const course = await prisma.course.update({ where: { id: courseId }, data: data as any })
    return course
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function deleteCourse(courseId: string) {
  try {
    await requireAdmin()
    await prisma.course.delete({ where: { id: courseId } })
    return { success: true }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function bulkUpdateCourseStatus(courseIds: string[], status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED') {
  try {
    await requireAdmin()
    await prisma.course.updateMany({
      where: { id: { in: courseIds } },
      data: { isPublished: status === 'PUBLISHED' },
    })
    return { success: true }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

// Section/Lesson Actions
export async function createSection(courseId: string, data: { title: string; description?: string; order: number }) {
  try {
    await requireAdmin()
    const section = await prisma.section.create({
      data: { ...data, courseId },
    })
    return section
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function updateSection(sectionId: string, data: Partial<{ title: string; description: string; order: number }>) {
  try {
    await requireAdmin()
    const section = await prisma.section.update({ where: { id: sectionId }, data })
    return section
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function deleteSection(sectionId: string) {
  try {
    await requireAdmin()
    await prisma.section.delete({ where: { id: sectionId } })
    return { success: true }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function reorderSections(sectionIds: string[]) {
  try {
    await requireAdmin()
    await prisma.$transaction(
      sectionIds.map((id, index) =>
        prisma.section.update({ where: { id }, data: { sortOrder: index } })
      )
    )
    return { success: true }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function createLesson(sectionId: string, data: {
  title: string
  type: 'VIDEO' | 'TEXT' | 'QUIZ'
  content?: string
  videoUrl?: string
  duration?: number
  order: number
}) {
  try {
    await requireAdmin()
    const lesson = await prisma.lesson.create({
      data: { ...data, sectionId, content: data.content ?? '' },
    })
    return lesson
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function updateLesson(lessonId: string, data: Partial<{
  title: string
  type: 'VIDEO' | 'TEXT' | 'QUIZ'
  content: string
  videoUrl: string
  duration: number
  order: number
}>) {
  try {
    await requireAdmin()
    const lesson = await prisma.lesson.update({ where: { id: lessonId }, data })
    return lesson
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function deleteLesson(lessonId: string) {
  try {
    await requireAdmin()
    await prisma.lesson.delete({ where: { id: lessonId } })
    return { success: true }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}

export async function reorderLessons(lessonIds: string[]) {
  try {
    await requireAdmin()
    await prisma.$transaction(
      lessonIds.map((id, index) =>
        prisma.lesson.update({ where: { id }, data: { sortOrder: index } })
      )
    )
    return { success: true }
  } catch (error) {
    const { error: message } = handleError(error)
    throw new Error(message)
  }
}