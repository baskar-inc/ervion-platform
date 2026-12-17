import { z } from 'zod'

// User Profile Schemas
export const updateProfileSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100).optional(),
  bio: z.string().max(500, 'Bio must be 500 characters or less').optional(),
  education: z.string().max(200, 'Education must be 200 characters or less').optional(),
  skills: z.array(z.string().max(50)).max(20, 'Maximum 20 skills allowed').optional(),
  avatarUrl: z.string().url('Avatar must be a valid URL').optional().or(z.literal('')),
  timezone: z.string().optional(),
})

export const userIdParamSchema = z.object({
  id: z.string().uuid('Invalid user ID'),
})

// Admin User Management Schemas
export const adminUserQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  role: z.enum(['STUDENT', 'ADMIN']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING']).optional(),
  search: z.string().max(100).optional(),
  sortBy: z.enum(['createdAt', 'fullName', 'email', 'enrollmentCount', 'applicationCount', 'certificateCount']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
})

export const adminUserBulkUpdateSchema = z.object({
  userIds: z.array(z.string().uuid('Invalid user ID')).min(1, 'At least one user ID required').max(100, 'Cannot update more than 100 users at once'),
  role: z.enum(['STUDENT', 'ADMIN']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
}).refine(data => data.role !== undefined || data.status !== undefined, {
  message: 'At least one of role or status must be provided',
})

export const adminUserUpdateSchema = z.object({
  role: z.enum(['STUDENT', 'ADMIN']).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100).optional(),
  avatarUrl: z.string().url('Avatar must be a valid URL').optional().or(z.literal('')),
  bio: z.string().max(500, 'Bio must be 500 characters or less').optional(),
  education: z.string().max(200, 'Education must be 200 characters or less').optional(),
  skills: z.array(z.string().max(50)).max(20, 'Maximum 20 skills allowed').optional(),
  timezone: z.string().optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
})

export const adminUserImpersonateSchema = z.object({
  userId: z.string().uuid('Invalid user ID'),
})

// Types
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type UserIdParam = z.infer<typeof userIdParamSchema>

export type AdminUserQueryInput = z.infer<typeof adminUserQuerySchema>
export type AdminUserBulkUpdateInput = z.infer<typeof adminUserBulkUpdateSchema>
export type AdminUserImpersonateInput = z.infer<typeof adminUserImpersonateSchema>
export type AdminUserUpdateInput = z.infer<typeof adminUserUpdateSchema>