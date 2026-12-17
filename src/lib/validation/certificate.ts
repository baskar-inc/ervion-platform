import { z } from 'zod'
import { randomBytes } from 'crypto'

// Certificate Schemas
export const issueCertificateSchema = z.object({
  userId: z.string().uuid('Invalid user ID'),
  courseId: z.string().uuid('Invalid course ID').optional(),
  certificateNumber: z.string().regex(/^ERV-\d{4}-[A-Z0-9]{8}$/, 'Invalid certificate number format').optional(),
  issuedWithoutCourse: z.boolean().default(false),
}).refine(
  (data) => {
    if (!data.issuedWithoutCourse && !data.courseId) {
      return false
    }
    return true
  },
  { message: 'Course ID is required when not issued without course', path: ['courseId'] }
)

export const updateCertificateSchema = z.object({
  verifiedAt: z.coerce.date().optional().nullable(),
  revoked: z.boolean().optional(),
})

export const certificateIdParamSchema = z.object({
  id: z.string().uuid('Invalid certificate ID'),
})

export const certificateNumberParamSchema = z.object({
  certificateNumber: z.string().regex(/^ERV-\d{4}-[A-Z0-9]{8}$/, 'Invalid certificate number format'),
})

export const certificateQuerySchema = z.object({
  userId: z.string().uuid().optional(),
  courseId: z.string().uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
})

// Types
export type IssueCertificateInput = z.infer<typeof issueCertificateSchema>
export type UpdateCertificateInput = z.infer<typeof updateCertificateSchema>
export type CertificateIdParam = z.infer<typeof certificateIdParamSchema>
export type CertificateNumberParam = z.infer<typeof certificateNumberParamSchema>
export type CertificateQueryInput = z.infer<typeof certificateQuerySchema>

// Certificate number generation - using cryptographically secure random
export function generateCertificateNumber(): string {
  const year = new Date().getFullYear()
  const randomPart = randomBytes(4).toString('hex').toUpperCase() // 8 hex chars
  return `ERV-${year}-${randomPart}`
}