import { z } from 'zod'

// Assessment Type Enum
export const assessmentTypeSchema = z.enum(['QUIZ', 'ASSIGNMENT', 'PROJECT'])

// Question Type Enum
export const questionTypeSchema = z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER', 'CODE'])

// Attempt Status Enum
export const attemptStatusSchema = z.enum(['IN_PROGRESS', 'SUBMITTED', 'GRADED', 'PASSED', 'FAILED'])

// Assessment Schemas
export const createAssessmentSchema = z.object({
  courseId: z.string().uuid('Invalid course ID'),
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().max(5000).optional(),
  type: assessmentTypeSchema.default('QUIZ'),
  passingScore: z.number().int().min(0, 'Passing score cannot be negative').max(100, 'Passing score cannot exceed 100').default(70),
  timeLimit: z.number().int().positive('Time limit must be positive minutes').optional(),
  sortOrder: z.number().int().nonnegative().default(0),
})

export const updateAssessmentSchema = createAssessmentSchema.partial()

export const assessmentIdParamSchema = z.object({
  id: z.string().uuid('Invalid assessment ID'),
})

export const assessmentQuerySchema = z.object({
  courseId: z.string().uuid('Invalid course ID'),
  published: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
})

// Question Schemas
const baseQuestionSchema = z.object({
  type: questionTypeSchema,
  text: z.string().min(1, 'Question text is required'),
  options: z.array(z.string()).optional(), // For MULTIPLE_CHOICE
  correctAnswer: z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.record(z.string())]).optional(), // For auto-grading - use record<string, string> for Prisma Json compatibility
  points: z.number().int().positive('Points must be positive').default(1),
  sortOrder: z.number().int().nonnegative().default(0),
})

export const createQuestionSchema = baseQuestionSchema.refine(
  (data) => {
    if (data.type === 'MULTIPLE_CHOICE') {
      return data.options && data.options.length >= 2
    }
    return true
  },
  { message: 'Multiple choice questions must have at least 2 options', path: ['options'] }
).refine(
  (data) => {
    if (data.type === 'MULTIPLE_CHOICE' || data.type === 'TRUE_FALSE') {
      return data.correctAnswer !== undefined
    }
    return true
  },
  { message: 'Correct answer is required for auto-graded question types', path: ['correctAnswer'] }
)

export const updateQuestionSchema = baseQuestionSchema.partial()

export const questionIdParamSchema = z.object({
  assessmentId: z.string().uuid('Invalid assessment ID'),
  questionId: z.string().uuid('Invalid question ID'),
})

// Assessment Attempt Schemas
export const startAttemptSchema = z.object({
  // No body needed, just auth
})

export const submitAttemptSchema = z.object({
  answers: z.record(z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.record(z.unknown())])),
})

export const gradeAttemptSchema = z.object({
  score: z.number().int().min(0, 'Score cannot be negative').max(100, 'Score cannot exceed 100'),
  feedback: z.string().max(2000).optional(),
})

export const attemptIdParamSchema = z.object({
  id: z.string().uuid('Invalid assessment ID'),
  attemptId: z.string().uuid('Invalid attempt ID'),
})

// Types
export type AssessmentType = z.infer<typeof assessmentTypeSchema>
export type QuestionType = z.infer<typeof questionTypeSchema>
export type AttemptStatus = z.infer<typeof attemptStatusSchema>

export type CreateAssessmentInput = z.infer<typeof createAssessmentSchema>
export type UpdateAssessmentInput = z.infer<typeof updateAssessmentSchema>
export type AssessmentIdParam = z.infer<typeof assessmentIdParamSchema>
export type AssessmentQueryInput = z.infer<typeof assessmentQuerySchema>

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>
export type QuestionIdParam = z.infer<typeof questionIdParamSchema>

export type StartAttemptInput = z.infer<typeof startAttemptSchema>
export type SubmitAttemptInput = z.infer<typeof submitAttemptSchema>
export type GradeAttemptInput = z.infer<typeof gradeAttemptSchema>
export type AttemptIdParam = z.infer<typeof attemptIdParamSchema>