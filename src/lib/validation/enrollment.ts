import { z } from 'zod'

// Enrollment Schemas
export const enrollSchema = z.object({
  courseId: z.string().uuid('Invalid course ID'),
})

export const updateLessonProgressSchema = z.object({
  lessonId: z.string().uuid('Invalid lesson ID'),
  completed: z.boolean(),
})

export const enrollmentCourseIdParamSchema = z.object({
  courseId: z.string().uuid('Invalid course ID'),
})

// Types
export type EnrollInput = z.infer<typeof enrollSchema>
export type UpdateLessonProgressInput = z.infer<typeof updateLessonProgressSchema>
export type EnrollmentCourseIdParam = z.infer<typeof enrollmentCourseIdParamSchema>