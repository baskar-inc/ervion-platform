import { z } from 'zod'

// Internship Type Enum
export const internshipTypeSchema = z.enum(['REMOTE', 'ONSITE', 'HYBRID'])

// Internship Schemas
export const createInternshipSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  companyName: z.string().min(2, 'Company name must be at least 2 characters').max(200),
  companyLogo: z.string().url('Company logo must be a valid URL').optional().or(z.literal('')),
  location: z.string().min(2, 'Location must be at least 2 characters').max(200),
  type: internshipTypeSchema,
  duration: z.string().min(1, 'Duration is required').max(100),
  stipend: z.string().max(100).optional().or(z.literal('')),
  description: z.string().min(50, 'Description must be at least 50 characters').max(10000),
  requirements: z.array(z.string()).min(1, 'At least one requirement is required'),
  applicationUrl: z.string().url('Application URL must be a valid URL').optional().or(z.literal('')),
  deadline: z.coerce.date().optional(),
  isPublished: z.boolean().default(false),
})

export const updateInternshipSchema = createInternshipSchema.partial()

export const internshipIdParamSchema = z.object({
  id: z.string().uuid('Invalid internship ID'),
})

export const internshipQuerySchema = z.object({
  location: z.string().max(100).optional(),
  type: internshipTypeSchema.optional(),
  skills: z.string().optional(), // comma-separated
  search: z.string().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
})

export const internshipAdminQuerySchema = z.object({
  isPublished: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
})

// Types
export type InternshipType = z.infer<typeof internshipTypeSchema>

export type CreateInternshipInput = z.infer<typeof createInternshipSchema>
export type UpdateInternshipInput = z.infer<typeof updateInternshipSchema>
export type InternshipIdParam = z.infer<typeof internshipIdParamSchema>
export type InternshipQueryInput = z.infer<typeof internshipQuerySchema>
export type InternshipAdminQueryInput = z.infer<typeof internshipAdminQuerySchema>