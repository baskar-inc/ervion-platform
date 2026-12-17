import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { adminUserQuerySchema, adminUserBulkUpdateSchema } from '@/lib/validation'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { revalidatePath } from 'next/cache'

// GET /api/admin/users - Paginated user list with filters
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminUsers', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const searchParams = request.nextUrl.searchParams
    const query = adminUserQuerySchema.parse({
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
      role: searchParams.get('role') || undefined,
      status: searchParams.get('status') || undefined,
      search: searchParams.get('search') || undefined,
      sortBy: searchParams.get('sortBy') || 'createdAt',
      sortOrder: searchParams.get('sortOrder') || 'desc',
      dateFrom: searchParams.get('dateFrom') || undefined,
      dateTo: searchParams.get('dateTo') || undefined,
    })

    // Build where clause
    const where: Record<string, unknown> = {}

    if (query.role) where.role = query.role
    if (query.status) where.status = query.status // Note: Profile doesn't have status field, using a virtual field
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {}
      if (query.dateFrom) (where.createdAt as Record<string, Date>).gte = query.dateFrom
      if (query.dateTo) (where.createdAt as Record<string, Date>).lte = query.dateTo
    }

    // Search across email, fullName
    if (query.search) {
      where.OR = [
        { fullName: { contains: query.search, mode: 'insensitive' } },
        { user: { email: { contains: query.search, mode: 'insensitive' } } },
      ]
    }

    // Build orderBy
    const orderBy: Record<string, 'asc' | 'desc'> = {}
    if (query.sortBy === 'fullName' || query.sortBy === 'email' || query.sortBy === 'createdAt') {
      orderBy[query.sortBy] = query.sortOrder
    } else {
      orderBy.createdAt = 'desc'
    }

    // Get users with counts
    const [profiles, total] = await Promise.all([
      prisma.profile.findMany({
        where,
        include: {
          user: { select: { email: true } },
        },
        orderBy,
        take: query.limit,
        skip: (query.page - 1) * query.limit,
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
        where: { userId: { in: userIds } },
        _count: { id: true },
      }),
      prisma.certificate.groupBy({
        by: ['userId'],
        where: { userId: { in: userIds } },
        _count: { id: true },
      }),
    ])

    // Convert groupBy results to maps for easy lookup
    const enrollmentCountMap = new Map(enrollmentCounts.map(e => [e.userId, e._count.id]))
    const applicationCountMap = new Map(applicationCounts.map(a => [a.userId, a._count.id]))
    const certificateCountMap = new Map(certificateCounts.map(c => [c.userId, c._count.id]))

    // Note: Profile model doesn't have a status field in Prisma schema
    // We'll derive status from last activity or use a default
    const users = profiles.map(profile => ({
      id: profile.id,
      email: profile.user.email,
      role: profile.role,
      status: 'ACTIVE', // Default - could be enhanced with lastLoginAt field
      profile: {
        fullName: profile.fullName,
        avatarUrl: profile.avatarUrl,
      },
      counts: {
        enrollments: enrollmentCountMap.get(profile.id) || 0,
        applications: applicationCountMap.get(profile.id) || 0,
        certificates: certificateCountMap.get(profile.id) || 0,
      },
      createdAt: profile.createdAt,
    }))

    return NextResponse.json({
      users,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// PATCH /api/admin/users - Bulk update role/status
export async function PATCH(request: NextRequest) {
  try {
    const { user } = await requireAdmin()

    // Rate limiting
    const rateLimitResult = await checkRateLimit('adminUsers', `admin:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const body = await request.json()
    const parsed = adminUserBulkUpdateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }

    const { userIds, role, status } = parsed.data

    // Prevent admin from demoting themselves
    if (role === 'STUDENT' && userIds.includes(user.id)) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Cannot change your own role' } },
        { status: 403 }
      )
    }

    // Build update data
    const updateData: Record<string, unknown> = {}
    if (role) updateData.role = role
    // Note: status field doesn't exist on Profile model, would need to be added or handled differently
    // For now, we'll just update role

    await prisma.$transaction(async (tx) => {
      // Update profiles
      await tx.profile.updateMany({
        where: { id: { in: userIds } },
        data: updateData,
      })

      // Create audit notifications
      await tx.notification.createMany({
        data: userIds.map(targetUserId => ({
          userId: user.id, // Admin user for audit trail
          type: 'SYSTEM',
          title: 'Admin Action: User Role Update',
          message: `Updated role for user ${targetUserId} to ${role}`,
          data: {
            action: 'USER_ROLE_UPDATE',
            adminId: user.id,
            targetUserId,
            newRole: role,
            timestamp: new Date().toISOString(),
          },
        })),
      })
    })

    revalidatePath('/admin/users')

    return NextResponse.json({ success: true, updatedCount: userIds.length })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}