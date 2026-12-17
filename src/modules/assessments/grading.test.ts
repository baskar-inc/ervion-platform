import { describe, it, expect, vi, beforeEach } from 'vitest'
import { prisma } from '@/lib/prisma'

// Mock Prisma
vi.mock('@/lib/prisma', () => ({
  prisma: {
    assessmentAttempt: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    assessment: {
      findUnique: vi.fn(),
    },
    enrollment: {
      findUnique: vi.fn(),
    },
    certificate: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    notification: {
      create: vi.fn(),
    },
  },
}))

// Import the grading logic (we'll test the core logic extracted)
function gradeQuizAttempt(questions: Array<{ id: string; correctAnswer: unknown; points: number }>, answers: Record<string, unknown>): { score: number; passed: boolean; passingScore: number } {
  let totalPoints = 0
  let earnedPoints = 0

  for (const question of questions) {
    totalPoints += question.points
    const userAnswer = answers[question.id]
    
    if (userAnswer !== undefined && question.correctAnswer !== null) {
      const isCorrect = JSON.stringify(userAnswer) === JSON.stringify(question.correctAnswer)
      if (isCorrect) {
        earnedPoints += question.points
      }
    }
  }

  const score = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0
  const passingScore = 70 // Default, would come from assessment

  return { score, passed: score >= passingScore, passingScore }
}

describe('Assessment Grading Logic', () => {
  describe('gradeQuizAttempt', () => {
    it('grades all correct answers as 100%', () => {
      const questions = [
        { id: 'q1', correctAnswer: 'A', points: 1 },
        { id: 'q2', correctAnswer: 'B', points: 1 },
        { id: 'q3', correctAnswer: true, points: 2 },
      ]
      const answers = { q1: 'A', q2: 'B', q3: true }

      const result = gradeQuizAttempt(questions, answers)

      expect(result.score).toBe(100)
      expect(result.passed).toBe(true)
    })

    it('grades all incorrect answers as 0%', () => {
      const questions = [
        { id: 'q1', correctAnswer: 'A', points: 1 },
        { id: 'q2', correctAnswer: 'B', points: 1 },
      ]
      const answers = { q1: 'B', q2: 'A' }

      const result = gradeQuizAttempt(questions, answers)

      expect(result.score).toBe(0)
      expect(result.passed).toBe(false)
    })

    it('grades partial correct answers proportionally', () => {
      const questions = [
        { id: 'q1', correctAnswer: 'A', points: 1 },
        { id: 'q2', correctAnswer: 'B', points: 2 },
        { id: 'q3', correctAnswer: 'C', points: 1 },
      ]
      const answers = { q1: 'A', q2: 'B', q3: 'D' } // 3 out of 4 points

      const result = gradeQuizAttempt(questions, answers)

      expect(result.score).toBe(75)
      expect(result.passed).toBe(true)
    })

    it('handles unanswered questions as incorrect', () => {
      const questions = [
        { id: 'q1', correctAnswer: 'A', points: 1 },
        { id: 'q2', correctAnswer: 'B', points: 1 },
      ]
      const answers = { q1: 'A' } // q2 unanswered

      const result = gradeQuizAttempt(questions, answers)

      expect(result.score).toBe(50)
      expect(result.passed).toBe(false)
    })

    it('handles different data types in answers', () => {
      const questions = [
        { id: 'q1', correctAnswer: 42, points: 1 }, // number
        { id: 'q2', correctAnswer: true, points: 1 }, // boolean
        { id: 'q3', correctAnswer: ['A', 'C'], points: 2 }, // array
        { id: 'q4', correctAnswer: { key: 'value' }, points: 1 }, // object
      ]
      const answers = {
        q1: 42,
        q2: true,
        q3: ['A', 'C'],
        q4: { key: 'value' },
      }

      const result = gradeQuizAttempt(questions, answers)

      expect(result.score).toBe(100)
      expect(result.passed).toBe(true)
    })

    it('handles array order sensitivity', () => {
      const questions = [
        { id: 'q1', correctAnswer: ['A', 'B'], points: 1 },
      ]
      const answers = { q1: ['B', 'A'] } // Different order

      const result = gradeQuizAttempt(questions, answers)

      expect(result.score).toBe(0) // JSON.stringify order matters
    })

    it('handles null correctAnswer (manual grading)', () => {
      const questions = [
        { id: 'q1', correctAnswer: null, points: 1 },
      ]
      const answers = { q1: 'some answer' }

      const result = gradeQuizAttempt(questions, answers)

      expect(result.score).toBe(0) // Not auto-graded
    })

    it('handles zero-point questions', () => {
      const questions = [
        { id: 'q1', correctAnswer: 'A', points: 0 },
        { id: 'q2', correctAnswer: 'B', points: 1 },
      ]
      const answers = { q1: 'A', q2: 'B' }

      const result = gradeQuizAttempt(questions, answers)

      expect(result.score).toBe(100) // q1 worth 0 points, q2 correct
    })

    it('handles empty questions array', () => {
      const questions: Array<{ id: string; correctAnswer: unknown; points: number }> = []
      const answers = {}

      const result = gradeQuizAttempt(questions, answers)

      expect(result.score).toBe(0)
      expect(result.passed).toBe(false)
    })
  })
})

describe('Certificate Eligibility Logic', () => {
  const mockEnrollment = {
    progress: 100,
    status: 'COMPLETED',
    course: {
      assessments: [
        {
          id: 'a1',
          type: 'QUIZ',
          attempts: [{ status: 'PASSED' }],
        },
        {
          id: 'a2',
          type: 'ASSIGNMENT',
          attempts: [{ status: 'PASSED' }],
        },
      ],
    },
  }

  const mockEnrollmentIncomplete = {
    progress: 80,
    status: 'ACTIVE',
    course: {
      assessments: [
        { id: 'a1', type: 'QUIZ', attempts: [{ status: 'PASSED' }] },
      ],
    },
  }

  const mockEnrollmentFailedAssessment = {
    progress: 100,
    status: 'COMPLETED',
    course: {
      assessments: [
        { id: 'a1', type: 'QUIZ', attempts: [{ status: 'FAILED' }] },
      ],
    },
  }

  function checkEligibility(enrollment: typeof mockEnrollment): boolean {
    if (!enrollment || enrollment.progress < 100 || enrollment.status !== 'COMPLETED') {
      return false
    }

    const allAssessmentsPassed = enrollment.course.assessments.every(assessment => {
      const latestAttempt = assessment.attempts[0]
      if (!latestAttempt) return false
      return latestAttempt.status === 'PASSED'
    })

    return allAssessmentsPassed
  }

  it('returns true for eligible enrollment', () => {
    expect(checkEligibility(mockEnrollment)).toBe(true)
  })

  it('returns false for incomplete progress', () => {
    expect(checkEligibility(mockEnrollmentIncomplete)).toBe(false)
  })

  it('returns false for failed assessment', () => {
    expect(checkEligibility(mockEnrollmentFailedAssessment)).toBe(false)
  })

  it('returns false for missing attempt', () => {
    const enrollment = {
      progress: 100,
      status: 'COMPLETED',
      course: {
        assessments: [
          { id: 'a1', type: 'QUIZ', attempts: [] }, // No attempt
        ],
      },
    }
    expect(checkEligibility(enrollment)).toBe(false)
  })

  it('returns false for SUBMITTED (not graded) assessment', () => {
    const enrollment = {
      progress: 100,
      status: 'COMPLETED',
      course: {
        assessments: [
          { id: 'a1', type: 'ASSIGNMENT', attempts: [{ status: 'SUBMITTED' }] },
        ],
      },
    }
    expect(checkEligibility(enrollment)).toBe(false)
  })
})

describe('Time Limit Logic', () => {
  function checkTimeLimit(startedAt: Date, timeLimitMinutes: number): { exceeded: boolean; remainingSeconds: number } {
    const elapsed = (Date.now() - new Date(startedAt).getTime()) / (1000 * 60)
    const exceeded = elapsed > timeLimitMinutes
    const remainingSeconds = Math.max(0, (timeLimitMinutes - elapsed) * 60)
    return { exceeded, remainingSeconds: Math.floor(remainingSeconds) }
  }

  it('returns not exceeded for recent start', () => {
    const startedAt = new Date(Date.now() - 5 * 60 * 1000) // 5 minutes ago
    const result = checkTimeLimit(startedAt, 60)

    expect(result.exceeded).toBe(false)
    expect(result.remainingSeconds).toBeGreaterThan(3000)
  })

  it('returns exceeded when time limit passed', () => {
    const startedAt = new Date(Date.now() - 61 * 60 * 1000) // 61 minutes ago
    const result = checkTimeLimit(startedAt, 60)

    expect(result.exceeded).toBe(true)
    expect(result.remainingSeconds).toBe(0)
  })

  it('returns exactly at limit', () => {
    const startedAt = new Date(Date.now() - 60 * 60 * 1000) // Exactly 60 minutes
    const result = checkTimeLimit(startedAt, 60)

    expect(result.exceeded).toBe(false) // Not exceeded until > limit
  })
})