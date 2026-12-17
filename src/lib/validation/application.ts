import { z } from 'zod'

// Application Status Enum
export const applicationStatusSchema = z.enum([
  'SUBMITTED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW_SCHEDULED',
  'OFFERED',
  'REJECTED',
  'WITHDRAWN',
])

// P1 FINDING-008: Constrain customAnswers
// Max 20 fields, keys ≤100 chars, values ≤1000 chars
const customAnswersSchema = z
  .record(z.string().max(1000, 'Answer value cannot exceed 1000 characters'))
  .refine(
    (obj) => Object.keys(obj).length <= 20,
    'Cannot have more than 20 custom answer fields'
  )
  .refine(
    (obj) => Object.keys(obj).every(key => key.length <= 100),
    'Custom answer keys cannot exceed 100 characters'
  )
  .optional()

// Student Application Submit Schema
export const submitApplicationSchema = z.object({
  coverLetter: z.string().max(5000, 'Cover letter cannot exceed 5000 characters').optional().or(z.literal('')),
  resumeUrl: z.string().url('Resume must be a valid URL').optional().or(z.literal('')),
  customAnswers: customAnswersSchema,
})

// Admin Status Update Schema
export const updateApplicationStatusSchema = z.object({
  status: applicationStatusSchema,
  feedback: z.string().max(2000, 'Feedback cannot exceed 2000 characters').optional().or(z.literal('')),
})

// Bulk Status Update Schema
export const bulkUpdateStatusSchema = z.object({
  applicationIds: z.array(z.string().uuid('Invalid application ID')).min(1, 'At least one application ID is required').max(100, 'Cannot update more than 100 applications at once'),
  status: applicationStatusSchema,
  feedback: z.string().max(2000, 'Feedback cannot exceed 2000 characters').optional().or(z.literal('')),
})

// Query Schemas
export const applicationQuerySchema = z.object({
  status: applicationStatusSchema.optional(),
  internshipId: z.string().uuid('Invalid internship ID').optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
})

export const applicationIdParamSchema = z.object({
  id: z.string().uuid('Invalid application ID'),
})

// Types
export type ApplicationStatus = z.infer<typeof applicationStatusSchema>

export type SubmitApplicationInput = z.infer<typeof submitApplicationSchema>
export type UpdateApplicationStatusInput = z.infer<typeof updateApplicationStatusSchema>
export type BulkUpdateStatusInput = z.infer<typeof bulkUpdateStatusSchema>
export type ApplicationQueryInput = z.infer<typeof applicationQuerySchema>
export type ApplicationIdParam = z.infer<typeof applicationIdParamSchema>