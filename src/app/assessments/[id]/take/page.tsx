'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/Progress'
import { RadioGroup, RadioGroupItem } from '@/components/ui/RadioGroup'
import { Textarea } from '@/components/ui/Textarea'
import { Modal, ConfirmModal } from '@/components/ui/Modal'
import { CodeEditor } from '@/components/ui/CodeEditor'
import { 
  ClockIcon, 
  AlertCircleIcon, 
  CheckIcon, 
  ChevronLeftIcon, 
  ChevronRightIcon,
  SaveIcon
} from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'

interface Question {
  id: string
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'CODE'
  text: string
  options: string[] | null
  correctAnswer: unknown
  points: number
  sortOrder: number
}

interface Assessment {
  id: string
  title: string
  description: string | null
  type: 'QUIZ' | 'ASSIGNMENT' | 'PROJECT'
  passingScore: number
  timeLimit: number | null
  course: { id: string; title: string; slug: string }
  questions: Question[]
}

interface Attempt {
  id: string
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED' | 'PASSED' | 'FAILED'
  startedAt: string
  userId?: string
  assessmentId?: string
  answers?: Record<string, unknown>
  score?: number | null
  submittedAt?: string | null
  gradedAt?: string | null
  graderId?: string | null
}

export default function AssessmentTakePage() {
  const router = useRouter()
  const params = useParams()
  const assessmentId = params.id as string
  
  const [assessment, setAssessment] = useState<Assessment | null>(null)
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [autoSaved, setAutoSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  
  // Load assessment and start attempt
  const fetchData = useCallback(async () => {
    try {
      const [assessmentRes, attemptRes] = await Promise.all([
        fetch(`/api/assessments/${assessmentId}`),
        fetch(`/api/assessments/${assessmentId}/attempt`, { method: 'POST' }),
      ])
      
      if (!assessmentRes.ok) {
        router.push('/dashboard')
        return
      }
      
      const assessmentData = await assessmentRes.json()
      setAssessment(assessmentData.assessment)
      
      let attemptData: { attempt: { id: string; status: string; startedAt: string; answers?: Record<string, unknown> } } | null = null
      if (attemptRes.ok) {
        attemptData = await attemptRes.json()
        // Construct full Attempt object from partial API response
        setAttempt({
          id: attemptData!.attempt.id,
          status: attemptData!.attempt.status as Attempt['status'],
          startedAt: attemptData!.attempt.startedAt,
          answers: attemptData!.attempt.answers,
        })
        // Load existing answers if any
        if (attemptData!.attempt.answers) {
          setAnswers(attemptData!.attempt.answers as Record<string, unknown>)
        }
      }
      
      // Calculate time remaining
      if (assessmentData.assessment.timeLimit) {
        const startedAt = new Date(attemptData?.attempt?.startedAt || Date.now()).getTime()
        const elapsed = (Date.now() - startedAt) / (1000 * 60)
        const remaining = Math.max(0, assessmentData.assessment.timeLimit - elapsed)
        setTimeRemaining(Math.floor(remaining * 60)) // Convert to seconds
      }
    } catch (error) {
      console.error('Failed to fetch assessment:', error)
      router.push('/dashboard')
    } finally {
      setLoading(false)
    }
  }, [assessmentId, router])
  
  useEffect(() => {
    fetchData()
  }, [fetchData])
  
  // Timer countdown
  useEffect(() => {
    if (!timeRemaining || timeRemaining <= 0) return
    
    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (!prev || prev <= 1) {
          // Time's up - auto submit
          handleSubmit(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [timeRemaining])
  
  // Auto-save answers
  const autoSave = useCallback(async () => {
    if (!attempt || !assessment) return
    
    try {
      setSaveError(null)
      const res = await fetch(`/api/assessments/${assessmentId}/attempt/${attempt.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      })
      
      if (res.ok) {
        setAutoSaved(true)
        setTimeout(() => setAutoSaved(false), 2000)
      }
    } catch (error) {
      setSaveError('Failed to auto-save')
      console.error('Auto-save failed:', error)
    }
  }, [attempt, assessment, answers, assessmentId])
  
  // Debounced auto-save
  useEffect(() => {
    if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current)
    autoSaveTimeoutRef.current = setTimeout(autoSave, 3000)
    return () => {
      if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current)
    }
  }, [answers, autoSave])
  
  const handleAnswerChange = (questionId: string, value: unknown) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }))
  }
  
  const handleSubmit = async (autoSubmit = false) => {
    if (!attempt || !assessment) return
    
    if (!autoSubmit) {
      setShowSubmitModal(true)
      return
    }
    
    setSubmitting(true)
    try {
      const res = await fetch(`/api/assessments/${assessmentId}/attempt/${attempt.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      })
      
      if (res.ok) {
        const data = await res.json()
        router.push(`/assessments/${assessmentId}/result/${data.attempt.id}`)
      } else {
        const error = await res.json()
        alert(error.error?.message || 'Failed to submit assessment')
      }
    } catch (error) {
      console.error('Submit failed:', error)
      alert('Failed to submit assessment')
    } finally {
      setSubmitting(false)
    }
  }
  
  const handleConfirmSubmit = () => {
    setShowSubmitModal(false)
    handleSubmit()
  }
  
  const currentQuestion = assessment?.questions[currentQuestionIndex]
  const progress = assessment ? ((currentQuestionIndex + 1) / assessment.questions.length) * 100 : 0
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }
  
  const isAnswered = (questionId: string) => {
    const answer = answers[questionId]
    if (answer === undefined || answer === null) return false
    if (Array.isArray(answer)) return answer.length > 0
    if (typeof answer === 'string') return answer.trim() !== ''
    return true
  }
  
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-6 px-4 space-y-6">
        <AssessmentSkeleton />
      </div>
    )
  }
  
  if (!assessment || !attempt) {
    return (
      <div className="max-w-4xl mx-auto py-6 px-4 text-center">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Assessment not found</h2>
        <Button variant="outline" onClick={() => router.push('/dashboard')}>
          Back to Dashboard
        </Button>
      </div>
    )
  }
  
  const unansweredCount = assessment.questions.filter(q => !isAnswered(q.id)).length
  const showTimeWarning = timeRemaining !== null && timeRemaining <= 300 // 5 minutes
  
  return (
    <div className="max-w-4xl mx-auto py-6 px-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <nav className="flex items-center gap-2 text-sm text-gray-500 mb-2" aria-label="Breadcrumb">
            <a href={`/courses/${assessment.course.slug}`} className="hover:text-gray-700">{assessment.course.title}</a>
            <ChevronRightIcon className="h-4 w-4" />
            <span className="text-indigo-600 font-medium">{assessment.title}</span>
          </nav>
          <h1 className="text-2xl font-bold text-gray-900">{assessment.title}</h1>
        </div>
        
        {/* Timer */}
        {timeRemaining !== null && (
          <div className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-lg',
            showTimeWarning ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-gray-100 text-gray-700'
          )}>
            <ClockIcon className={cn('h-5 w-5', showTimeWarning && 'animate-pulse')} />
            <span>{formatTime(timeRemaining)}</span>
            {showTimeWarning && <AlertCircleIcon className="h-5 w-5" />}
          </div>
        )}
      </div>
      
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="font-medium text-gray-700">Question {currentQuestionIndex + 1} of {assessment.questions.length}</span>
          <span className="text-gray-500">
            {assessment.questions.filter(q => isAnswered(q.id)).length} answered
            {unansweredCount > 0 && <span className="text-red-500 ml-2">({unansweredCount} unanswered)</span>}
          </span>
        </div>
        <Progress value={progress} showLabel />
      </div>
      
      {/* Question Navigation */}
      <div className="flex flex-wrap gap-1 mb-6" role="navigation" aria-label="Question navigation">
        {assessment.questions.map((q, i) => (
          <button
            key={q.id}
            onClick={() => setCurrentQuestionIndex(i)}
            className={cn(
              'w-10 h-10 rounded-lg text-sm font-medium transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-indigo-500',
              i === currentQuestionIndex
                ? 'bg-indigo-600 text-white'
                : isAnswered(q.id)
                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            )}
            aria-label={`Question ${i + 1}`}
            aria-current={i === currentQuestionIndex ? 'step' : undefined}
          >
            {i + 1}
          </button>
        ))}
      </div>
      
      {/* Question Content */}
      {currentQuestion && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className="text-xs capitalize">
                {currentQuestion.type.replace('_', ' ')}
              </Badge>
              <span className="text-sm text-gray-500">{currentQuestion.points} points</span>
            </div>
            <CardTitle className="text-lg">{currentQuestion.text}</CardTitle>
          </CardHeader>
          <CardContent>
            <QuestionRenderer
              question={currentQuestion}
              answer={answers[currentQuestion.id]}
              onChange={(value) => handleAnswerChange(currentQuestion.id, value)}
            />
          </CardContent>
        </Card>
      )}
      
      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-4 mt-6 pt-4 border-t border-gray-200">
        <Button
          variant="outline"
          onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
          disabled={currentQuestionIndex === 0}
          className="flex items-center gap-2"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Previous
        </Button>
        
        <div className="flex-1" />
        
        <Button
          variant="outline"
          onClick={autoSave}
          disabled={autoSaved}
          className="flex items-center gap-2 text-sm"
        >
          {autoSaved ? (
            <>
              <CheckIcon className="h-4 w-4 text-green-600" />
              Saved
            </>
          ) : (
            <>
              <SaveIcon className="h-4 w-4" />
              Save Progress
            </>
          )}
        </Button>
        
        {saveError && (
          <span className="text-sm text-red-500">{saveError}</span>
        )}
        
        <div className="flex-1" />
        
        {currentQuestionIndex < assessment.questions.length - 1 ? (
          <Button
            onClick={() => setCurrentQuestionIndex(prev => Math.min(assessment.questions.length - 1, prev + 1))}
            className="flex items-center gap-2"
          >
            Next
            <ChevronRightIcon className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            onClick={() => handleSubmit()}
            loading={submitting}
            size="lg"
            className="flex items-center gap-2"
          >
            Submit Assessment
            <CheckIcon className="h-4 w-4" />
          </Button>
        )}
      </div>
      
      {/* Submit Confirmation Modal */}
      <ConfirmModal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        onConfirm={handleConfirmSubmit}
        title="Submit Assessment"
        message={unansweredCount > 0 
          ? `You have ${unansweredCount} unanswered question${unansweredCount > 1 ? 's' : ''}. Are you sure you want to submit?`
          : 'Are you sure you want to submit your assessment? You cannot change your answers after submitting.'
        }
        confirmText="Submit"
        variant="primary"
        loading={submitting}
      />
    </div>
  )
}

function QuestionRenderer({ question, answer, onChange }: { 
  question: Question
  answer: unknown
  onChange: (value: unknown) => void
}) {
  switch (question.type) {
    case 'MULTIPLE_CHOICE':
      return (
        <RadioGroup
          value={answer as string}
          onValueChange={onChange}
          className="space-y-3"
        >
          {question.options?.map((option, i) => (
            <div key={i} className="relative">
              <RadioGroupItem value={option} className="peer" />
              <label className={cn(
                'flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors',
                'peer-checked:border-indigo-500 peer-checked:bg-indigo-50',
                'hover:border-indigo-300 hover:bg-gray-50'
              )}>
                <span className={cn(
                  'w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors',
                  'peer-checked:border-indigo-500 peer-checked:bg-indigo-500',
                  'border-gray-300'
                )}>
                  {answer === option && (
                    <span className="w-2.5 h-2.5 rounded-full bg-white" />
                  )}
                </span>
                <span className="text-gray-900">{option}</span>
              </label>
            </div>
          ))}
        </RadioGroup>
      )
    
    case 'TRUE_FALSE':
      return (
        <RadioGroup
          value={answer as string}
          onValueChange={onChange}
          className="flex gap-6"
        >
          {['True', 'False'].map(option => (
            <label key={option} className={cn(
              'flex items-center gap-2 cursor-pointer px-6 py-3 rounded-lg border-2 transition-colors',
              'peer-checked:border-indigo-500 peer-checked:bg-indigo-50',
              'hover:border-indigo-300 hover:bg-gray-50'
            )}>
              <input
                type="radio"
                className="peer sr-only"
                value={option}
                checked={answer === option}
                onChange={() => onChange(option)}
              />
              <span className="font-medium text-gray-900">{option}</span>
            </label>
          ))}
        </RadioGroup>
      )
    
    case 'SHORT_ANSWER':
      return (
        <Textarea
          value={answer as string}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type your answer here..."
          className="min-h-[120px]"
        />
      )
    
    case 'CODE':
      return (
        <CodeEditor
          value={answer as string}
          onChange={(e) => onChange(e.target.value)}
          placeholder="// Write your code here..."
          language="javascript"
        />
      )
    
    default:
      return <div>Unknown question type</div>
  }
}

function AssessmentSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 bg-gray-200 rounded w-1/2" />
      <div className="h-4 bg-gray-200 rounded w-full" />
      <div className="h-64 bg-gray-200 rounded-xl" />
      <div className="space-y-3">
        <div className="h-20 bg-gray-200 rounded" />
        <div className="h-20 bg-gray-200 rounded" />
        <div className="h-20 bg-gray-200 rounded" />
      </div>
    </div>
  )
}