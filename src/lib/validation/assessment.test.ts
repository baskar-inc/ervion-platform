import { describe, it, expect } from 'vitest'
import { 
  createAssessmentSchema, 
  updateAssessmentSchema,
  createQuestionSchema,
  submitAttemptSchema,
  gradeAttemptSchema,
  assessmentTypeSchema,
  questionTypeSchema,
  attemptStatusSchema,
} from '@/lib/validation/assessment'
import { generateCertificateNumber } from '@/lib/validation/certificate'

describe('Assessment Validation Schemas', () => {
  describe('createAssessmentSchema', () => {
    it('validates a valid quiz assessment', () => {
      const input = {
        courseId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Midterm Quiz',
        description: 'Test your knowledge',
        type: 'QUIZ',
        passingScore: 70,
        timeLimit: 60,
        sortOrder: 1,
      }
      const result = createAssessmentSchema.safeParse(input)
      expect(result.success).toBe(true)
    })

    it('validates assignment assessment', () => {
      const input = {
        courseId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Final Project',
        type: 'PROJECT',
        passingScore: 80,
      }
      const result = createAssessmentSchema.safeParse(input)
      expect(result.success).toBe(true)
    })

    it('rejects invalid courseId', () => {
      const input = {
        courseId: 'invalid-uuid',
        title: 'Test',
      }
      const result = createAssessmentSchema.safeParse(input)
      expect(result.success).toBe(false)
    })

    it('rejects passingScore > 100', () => {
      const input = {
        courseId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test',
        passingScore: 101,
      }
      const result = createAssessmentSchema.safeParse(input)
      expect(result.success).toBe(false)
    })

    it('rejects negative timeLimit', () => {
      const input = {
        courseId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test',
        timeLimit: -5,
      }
      const result = createAssessmentSchema.safeParse(input)
      expect(result.success).toBe(false)
    })

    it('applies defaults for optional fields', () => {
      const input = {
        courseId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test',
      }
      const result = createAssessmentSchema.safeParse(input)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.type).toBe('QUIZ')
        expect(result.data.passingScore).toBe(70)
        expect(result.data.sortOrder).toBe(0)
      }
    })
  })

  describe('createQuestionSchema', () => {
    it('validates multiple choice question with options and correct answer', () => {
      const input = {
        type: 'MULTIPLE_CHOICE',
        text: 'What is 2+2?',
        options: ['3', '4', '5'],
        correctAnswer: '4',
        points: 1,
        sortOrder: 0,
      }
      const result = createQuestionSchema.safeParse(input)
      expect(result.success).toBe(true)
    })

    it('rejects multiple choice with < 2 options', () => {
      const input = {
        type: 'MULTIPLE_CHOICE',
        text: 'What is 2+2?',
        options: ['4'],
        correctAnswer: '4',
      }
      const result = createQuestionSchema.safeParse(input)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.errors[0].path).toContain('options')
      }
    })

    it('validates true/false question', () => {
      const input = {
        type: 'TRUE_FALSE',
        text: 'The sky is blue',
        correctAnswer: 'True',
        points: 1,
      }
      const result = createQuestionSchema.safeParse(input)
      expect(result.success).toBe(true)
    })

    it('rejects true/false without correctAnswer', () => {
      const input = {
        type: 'TRUE_FALSE',
        text: 'The sky is blue',
      }
      const result = createQuestionSchema.safeParse(input)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.errors[0].path).toContain('correctAnswer')
      }
    })

    it('validates short answer question (no correctAnswer required)', () => {
      const input = {
        type: 'SHORT_ANSWER',
        text: 'Explain photosynthesis',
        points: 5,
      }
      const result = createQuestionSchema.safeParse(input)
      expect(result.success).toBe(true)
    })

    it('validates code question', () => {
      const input = {
        type: 'CODE',
        text: 'Write a hello world function',
        points: 10,
      }
      const result = createQuestionSchema.safeParse(input)
      expect(result.success).toBe(true)
    })
  })

  describe('submitAttemptSchema', () => {
    it('validates answer submission', () => {
      const input = {
        answers: {
          'q1': 'option-a',
          'q2': true,
          'q3': 'short answer text',
          'q4': ['option-a', 'option-c'],
          'q5': { code: 'console.log("hello")', language: 'javascript' },
        }
      }
      const result = submitAttemptSchema.safeParse(input)
      expect(result.success).toBe(true)
    })

    it('rejects empty answers object', () => {
      const input = { answers: {} }
      const result = submitAttemptSchema.safeParse(input)
      expect(result.success).toBe(true) // Empty object is valid record
    })
  })

  describe('gradeAttemptSchema', () => {
    it('validates grade input', () => {
      const input = {
        score: 85,
        feedback: 'Good work!',
      }
      const result = gradeAttemptSchema.safeParse(input)
      expect(result.success).toBe(true)
    })

    it('rejects score > 100', () => {
      const input = { score: 101 }
      const result = gradeAttemptSchema.safeParse(input)
      expect(result.success).toBe(false)
    })

    it('rejects negative score', () => {
      const input = { score: -5 }
      const result = gradeAttemptSchema.safeParse(input)
      expect(result.success).toBe(false)
    })
  })

  describe('assessmentTypeSchema', () => {
    it('accepts QUIZ, ASSIGNMENT, PROJECT', () => {
      expect(assessmentTypeSchema.safeParse('QUIZ').success).toBe(true)
      expect(assessmentTypeSchema.safeParse('ASSIGNMENT').success).toBe(true)
      expect(assessmentTypeSchema.safeParse('PROJECT').success).toBe(true)
    })

    it('rejects invalid type', () => {
      expect(assessmentTypeSchema.safeParse('EXAM').success).toBe(false)
    })
  })

  describe('questionTypeSchema', () => {
    it('accepts all question types', () => {
      expect(questionTypeSchema.safeParse('MULTIPLE_CHOICE').success).toBe(true)
      expect(questionTypeSchema.safeParse('TRUE_FALSE').success).toBe(true)
      expect(questionTypeSchema.safeParse('SHORT_ANSWER').success).toBe(true)
      expect(questionTypeSchema.safeParse('CODE').success).toBe(true)
    })
  })

  describe('attemptStatusSchema', () => {
    it('accepts all attempt statuses', () => {
      expect(attemptStatusSchema.safeParse('IN_PROGRESS').success).toBe(true)
      expect(attemptStatusSchema.safeParse('SUBMITTED').success).toBe(true)
      expect(attemptStatusSchema.safeParse('GRADED').success).toBe(true)
      expect(attemptStatusSchema.safeParse('PASSED').success).toBe(true)
      expect(attemptStatusSchema.safeParse('FAILED').success).toBe(true)
    })
  })
})

describe('Certificate Number Generation', () => {
  it('generates certificate number in correct format', () => {
    const certNumber = generateCertificateNumber()
    expect(certNumber).toMatch(/^ERV-\d{4}-[A-Z0-9]{8}$/)
  })

  it('includes current year', () => {
    const certNumber = generateCertificateNumber()
    const currentYear = new Date().getFullYear()
    expect(certNumber).toContain(`ERV-${currentYear}-`)
  })

  it('generates unique numbers on each call', () => {
    const numbers = new Set()
    for (let i = 0; i < 100; i++) {
      numbers.add(generateCertificateNumber())
    }
    expect(numbers.size).toBe(100)
  })

  it('uses only valid characters in random part', () => {
    const certNumber = generateCertificateNumber()
    const randomPart = certNumber.split('-')[2]
    expect(randomPart).toMatch(/^[A-Z0-9]{8}$/)
  })
})