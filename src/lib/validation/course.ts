import { z } from 'zod'

// Course Level Enum
export const courseLevelSchema = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'])

// Video Provider Enum
export const videoProviderSchema = z.enum(['YOUTUBE', 'VIMEO'])

// Course Schemas
export const createCourseSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  slug: z.string().min(3, 'Slug must be at least 3 characters').max(100).regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  description: z.string().min(10, 'Description must be at least 10 characters').max(5000),
  categoryId: z.string().uuid('Invalid category ID'),
  level: courseLevelSchema.default('BEGINNER'),
  duration: z.number().int().positive('Duration must be a positive integer').optional(),
  thumbnailUrl: z.string().url('Thumbnail must be a valid URL').optional().or(z.literal('')),
})

export const updateCourseSchema = createCourseSchema.partial()

export const courseIdParamSchema = z.object({
  id: z.string().uuid('Invalid course ID'),
})

export const courseQuerySchema = z.object({
  categoryId: z.string().uuid().optional(),
  level: courseLevelSchema.optional(),
  search: z.string().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
})

// Section Schemas
export const createSectionSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').max(200),
  description: z.string().max(1000).optional(),
  sortOrder: z.number().int().nonnegative().default(0),
})

export const updateSectionSchema = createSectionSchema.partial()

export const sectionIdParamSchema = z.object({
  courseId: z.string().uuid('Invalid course ID'),
  sectionId: z.string().uuid('Invalid section ID'),
})

// Lesson Schemas
export const createLessonSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').max(200),
  content: z.string().min(1, 'Content is required'),
  videoUrl: z.string().url('Video must be a valid URL').optional().or(z.literal('')),
  videoProvider: videoProviderSchema.optional(),
  duration: z.number().int().positive('Duration must be positive seconds').optional(),
  sortOrder: z.number().int().nonnegative().default(0),
  isFree: z.boolean().default(false),
})

export const updateLessonSchema = createLessonSchema.partial()

export const lessonIdParamSchema = z.object({
  courseId: z.string().uuid('Invalid course ID'),
  sectionId: z.string().uuid('Invalid section ID'),
  lessonId: z.string().uuid('Invalid lesson ID'),
})

// Category Schemas
export const createCategorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  slug: z.string().min(2, 'Slug must be at least 2 characters').max(100).regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  description: z.string().max(500).optional(),
  icon: z.string().max(50).optional(),
  sortOrder: z.number().int().nonnegative().default(0),
})

export const updateCategorySchema = createCategorySchema.partial()

export const categoryIdParamSchema = z.object({
  id: z.string().uuid('Invalid category ID'),
})

// Section/Lesson Reorder Schemas (for drag-drop)
export const sectionReorderSchema = z.object({
  sectionOrders: z.array(z.object({
    id: z.string().uuid('Invalid section ID'),
    sortOrder: z.number().int().nonnegative(),
  })).min(1),
})

export const lessonReorderSchema = z.object({
  lessonOrders: z.array(z.object({
    id: z.string().uuid('Invalid lesson ID'),
    sortOrder: z.number().int().nonnegative(),
    sectionId: z.string().uuid('Invalid section ID'),
  })).min(1),
})

// Admin Course Schemas (with nested sections/lessons)
export const adminCreateCourseSchema = createCourseSchema.extend({
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  sections: z.array(z.object({
    title: z.string().min(2, 'Section title must be at least 2 characters').max(200),
    description: z.string().max(1000).optional(),
    sortOrder: z.number().int().nonnegative().default(0),
    lessons: z.array(z.object({
      title: z.string().min(2, 'Lesson title must be at least 2 characters').max(200),
      content: z.string().min(1, 'Lesson content is required'),
      videoUrl: z.string().url('Video must be a valid URL').optional().or(z.literal('')),
      videoProvider: videoProviderSchema.optional(),
      duration: z.number().int().positive('Duration must be positive seconds').optional(),
      sortOrder: z.number().int().nonnegative().default(0),
      isFree: z.boolean().default(false),
    })).default([]),
  })).default([]),
})

export const adminUpdateCourseSchema = updateCourseSchema.extend({
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
  sections: z.array(z.object({
    id: z.string().uuid().optional(), // Optional for new sections
    title: z.string().min(2, 'Section title must be at least 2 characters').max(200),
    description: z.string().max(1000).optional(),
    sortOrder: z.number().int().nonnegative().default(0),
    lessons: z.array(z.object({
      id: z.string().uuid().optional(), // Optional for new lessons
      title: z.string().min(2, 'Lesson title must be at least 2 characters').max(200),
      content: z.string().min(1, 'Lesson content is required'),
      videoUrl: z.string().url('Video must be a valid URL').optional().or(z.literal('')),
      videoProvider: videoProviderSchema.optional(),
      duration: z.number().int().positive('Duration must be positive seconds').optional(),
      sortOrder: z.number().int().nonnegative().default(0),
      isFree: z.boolean().default(false),
    })).default([]),
  })).optional(),
})

// Admin Course Query Schema
export const adminCourseQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
  categoryId: z.string().uuid().optional(),
  search: z.string().max(100).optional(),
})

// Bulk Update Course Status Schema
export const bulkUpdateCourseStatusSchema = z.object({
  courseIds: z.array(z.string().uuid('Invalid course ID')).min(1, 'At least one course ID required').max(100, 'Cannot update more than 100 courses at once'),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
})

// Types
export type CreateCourseInput = z.infer<typeof createCourseSchema>
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>
export type CourseIdParam = z.infer<typeof courseIdParamSchema>
export type CourseQueryInput = z.infer<typeof courseQuerySchema>

export type CreateSectionInput = z.infer<typeof createSectionSchema>
export type UpdateSectionInput = z.infer<typeof updateSectionSchema>
export type SectionIdParam = z.infer<typeof sectionIdParamSchema>

export type CreateLessonInput = z.infer<typeof createLessonSchema>
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>
export type LessonIdParam = z.infer<typeof lessonIdParamSchema>

export type CreateCategoryInput = z.infer<typeof createCategorySchema>
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>
export type CategoryIdParam = z.infer<typeof categoryIdParamSchema>

export type SectionReorderInput = z.infer<typeof sectionReorderSchema>
export type LessonReorderInput = z.infer<typeof lessonReorderSchema>
export type AdminCreateCourseInput = z.infer<typeof adminCreateCourseSchema>
export type AdminUpdateCourseInput = z.infer<typeof adminUpdateCourseSchema>
export type AdminCourseQueryInput = z.infer<typeof adminCourseQuerySchema>
export type BulkUpdateCourseStatusInput = z.infer<typeof bulkUpdateCourseStatusSchema>

// Full Section and Lesson types (matching Prisma models)
export interface Section {
  id: string
  courseId?: string
  title: string
  description: string | null
  sortOrder?: number
  createdAt?: Date
  updatedAt?: Date
  lessons: Lesson[]
}

export interface Lesson {
  id: string
  sectionId?: string
  title: string
  content: string
  videoUrl: string | null
  videoProvider?: 'YOUTUBE' | 'VIMEO' | null
  duration?: number | null
  sortOrder?: number
  isFree?: boolean
  createdAt?: Date
  updatedAt?: Date
  type?: 'VIDEO' | 'TEXT' | 'QUIZ'
}