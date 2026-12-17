'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/Progress'
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon, 
  AwardIcon, 
  ArrowRightIcon,
  RefreshCwIcon,
  CheckIcon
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
  userId: string
  assessmentId: string
  answers: Record<string, unknown>
  score: number | null
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED' | 'PASSED' | 'FAILED'
  startedAt: string
  submittedAt: string | null
  gradedAt: string | null
  graderId: string | null
  assessment: Assessment
}

export default function AssessmentResultPage() {
  const router = useRouter()
  const params = useParams()
  const assessmentId = params.id as string
  const attemptId = params.attemptId as string
  
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [loading, setLoading] = useState(true)
  const [retaking, setRetaking] = useState(false)
  
  const fetchAttempt = async () => {
    try {
      const res = await fetch(`/api/assessments/${assessmentId}/attempt/${attemptId}`)
      if (res.ok) {
        const data = await res.json()
        setAttempt(data.attempt)
      } else {
        router.push('/dashboard')
      }
    } catch (error) {
      console.error('Failed to fetch attempt:', error)
      router.push('/dashboard')
    } finally {
      setLoading(false)
    }
  }
  
  useEffect(() => {
    fetchAttempt()
  }, [assessmentId, attemptId, router])
  
  const handleRetake = async () => {
    if (!attempt) return
    setRetaking(true)
    try {
      const res = await fetch(`/api/assessments/${assessmentId}/attempt`, {
        method: 'POST',
      })
      if (res.ok) {
        const data = await res.json()
        router.push(`/assessments/${assessmentId}/take`)
        router.refresh()
      }
    } catch (error) {
      console.error('Failed to start new attempt:', error)
    } finally {
      setRetaking(false)
    }
  }
  
  const formatTime = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleString()
  }
  
  const getTimeSpent = () => {
    if (!attempt?.startedAt || !attempt?.submittedAt) return null
    const started = new Date(attempt.startedAt).getTime()
    const submitted = new Date(attempt.submittedAt).getTime()
    const diff = submitted - started
    const minutes = Math.floor(diff / (1000 * 60))
    const seconds = Math.floor((diff % (1000 * 60)) / 1000)
    return `${minutes}m ${seconds}s`
  }
  
  const isAnswerCorrect = (question: Question, userAnswer: unknown) => {
    if (question.correctAnswer === null || question.correctAnswer === undefined) return null
    if (userAnswer === undefined || userAnswer === null) return false
    return JSON.stringify(userAnswer) === JSON.stringify(question.correctAnswer)
  }
  
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-6 px-4 space-y-6">
        <ResultSkeleton />
      </div>
    )
  }
  
  if (!attempt) {
    return (
      <div className="max-w-4xl mx-auto py-6 px-4 text-center">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Attempt not found</h2>
        <Button variant="outline" onClick={() => router.push('/dashboard')}>
          Back to Dashboard
        </Button>
      </div>
    )
  }
  
  const { assessment, score, status, answers } = attempt
  const passed = status === 'PASSED'
  const isQuiz = assessment.type === 'QUIZ'
  const showReview = isQuiz && (status === 'PASSED' || status === 'FAILED' || status === 'GRADED')
  
  return (
    <div className="max-w-4xl mx-auto py-6 px-4 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-sm text-gray-500 mb-2" aria-label="Breadcrumb">
            <a href={`/courses/${assessment.course.slug}`} className="hover:text-gray-700">{assessment.course.title}</a>
            <span className="mx-1">/</span>
            <a href={`/courses/${assessment.course.slug}/assessments`} className="hover:text-gray-700">Assessments</a>
            <span className="mx-1">/</span>
            <span className="text-indigo-600 font-medium">{assessment.title}</span>
          </nav>
          <h1 className="text-2xl font-bold text-gray-900">{assessment.title}</h1>
        </div>
        
        <Badge 
          className={cn('text-lg px-4 py-2', passed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800')}
        >
          {passed ? (
            <>
              <CheckCircleIcon className="h-4 w-4 mr-1" />
              PASSED
            </>
          ) : status === 'FAILED' ? (
            <>
              <XCircleIcon className="h-4 w-4 mr-1" />
              FAILED
            </>
          ) : status === 'SUBMITTED' ? (
            'Submitted - Awaiting Grade'
          ) : status === 'GRADED' ? (
            'Graded'
          ) : (
            'In Progress'
          )}
        </Badge>
      </div>
      
      {/* Score Summary */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid md:grid-cols-4 gap-6">
            <div className="md:col-span-2 text-center">
              <div className="text-5xl font-bold text-gray-900 mb-2">
                {score !== null ? `${score}%` : '—'}
              </div>
              <div className="text-lg text-gray-600">
                Passing Score: {assessment.passingScore}%
              </div>
              {score !== null && (
                <Progress value={score} max={100} className="mt-4 max-w-xs mx-auto" />
              )}
            </div>
            
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">Time Spent</p>
                <p className="text-2xl font-bold text-gray-900 flex items-center gap-2 justify-center">
                  <ClockIcon className="h-6 w-6" />
                  {getTimeSpent() || 'N/A'}
                </p>
              </div>
              
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">Submitted</p>
                <p className="font-medium text-gray-900">{formatTime(attempt.submittedAt)}</p>
              </div>
              
              {attempt.gradedAt && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500">Graded</p>
                  <p className="font-medium text-gray-900">{formatTime(attempt.gradedAt)}</p>
                </div>
              )}
            </div>
            
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">Status</p>
                <p className="font-medium text-gray-900 capitalize">{status.toLowerCase().replace('_', ' ')}</p>
              </div>
              
              {attempt.assessment.timeLimit && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500">Time Limit</p>
                  <p className="font-medium text-gray-900 flex items-center gap-2 justify-center">
                    <ClockIcon className="h-5 w-5" />
                    {Math.floor(attempt.assessment.timeLimit / 60)}h {attempt.assessment.timeLimit % 60}m
                  </p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Certificate Notification */}
      {passed && assessment.type === 'QUIZ' && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4 p-4 bg-white rounded-lg border border-green-100">
              <div className="p-3 bg-green-100 rounded-full">
                <AwardIcon className="h-8 w-8 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-green-800">Congratulations!</h3>
                <p className="text-green-700">You passed this assessment. If you've completed all course requirements, you may be eligible for a certificate.</p>
              </div>
              <div className="ml-auto">
                <Button variant="outline" className="bg-white border-green-300 text-green-700 hover:bg-green-50" asChild>
                  <a href="/certificates">View Certificates</a>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Question Review */}
      {showReview && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircleIcon className="h-6 w-6" />
              Question Review
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-6">
              {assessment.questions.map((question, index) => {
                const userAnswer = answers[question.id]
                const isCorrect = isAnswerCorrect(question, userAnswer)
                
                return (
                  <div key={question.id} className={cn(
                    'p-4 rounded-lg border',
                    isCorrect === true ? 'border-green-200 bg-green-50' : 
                    isCorrect === false ? 'border-red-200 bg-red-50' : 
                    'border-gray-200 bg-gray-50'
                  )}>
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm font-medium text-gray-500">Question {index + 1}</span>
                          <Badge variant="outline" className="text-xs capitalize">
                            {question.type.replace('_', ' ')}
                          </Badge>
                          {isCorrect !== null && (
                            <Badge className={cn(
                              isCorrect ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            )}>
                              {isCorrect ? 'Correct' : 'Incorrect'}
                            </Badge>
                          )}
                        </div>
                        <p className="text-gray-900">{question.text}</p>
                      </div>
                      <div className="text-right text-sm text-gray-500">
                        {question.points} pts
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      {/* User Answer */}
                      <div className="p-3 bg-white rounded border">
                        <p className="text-sm font-medium text-gray-500 mb-1">Your Answer</p>
                        <AnswerDisplay 
                          question={question} 
                          answer={userAnswer} 
                          isCorrect={isCorrect === true}
                        />
                      </div>
                      
                      {/* Correct Answer */}
                      {isCorrect === false && question.correctAnswer !== null && (
                        <div className="p-3 bg-white rounded border border-green-200">
                          <p className="text-sm font-medium text-green-700 mb-1 flex items-center gap-1">
                            <CheckCircleIcon className="h-4 w-4" />
                            Correct Answer
                          </p>
                          <AnswerDisplay 
                            question={question} 
                            answer={question.correctAnswer} 
                            isCorrect={true}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Assignment/Project Feedback */}
      {!isQuiz && status === 'GRADED' && (
        <Card>
          <CardHeader>
            <CardTitle>Grader Feedback</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-gray-600">Your submission has been graded. Score: {score}%</p>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Actions */}
      <div className="flex items-center justify-between gap-4 pt-4 border-t border-gray-200">
        <Button variant="outline" asChild>
          <a href={`/courses/${assessment.course.slug}`}>
            <ArrowRightIcon className="h-4 w-4 mr-1" />
            Back to Course
          </a>
        </Button>
        
        <div className="flex-1" />
        
        {!passed && assessment.type === 'QUIZ' && (
          <Button 
            onClick={handleRetake} 
            loading={retaking}
            className="flex items-center gap-2"
          >
            <RefreshCwIcon className="h-4 w-4" />
            Retake Assessment
          </Button>
        )}
        
        {passed && (
          <Button variant="outline" asChild>
            <a href="/certificates">
              View Certificates
              <ArrowRightIcon className="h-4 w-4 ml-1" />
            </a>
          </Button>
        )}
      </div>
    </div>
  )
}

function AnswerDisplay({ question, answer, isCorrect }: { 
  question: Question
  answer: unknown
  isCorrect: boolean
}) {
  if (answer === undefined || answer === null || answer === '') {
    return <p className="text-gray-400 italic">No answer provided</p>
  }
  
  switch (question.type) {
    case 'MULTIPLE_CHOICE':
      return (
        <div className={cn('p-2 rounded', isCorrect ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800')}>
          {answer as string}
        </div>
      )
    case 'TRUE_FALSE':
      return (
        <div className={cn('p-2 rounded font-medium', isCorrect ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800')}>
          {answer as string}
        </div>
      )
    case 'SHORT_ANSWER':
      return (
        <p className={cn('font-mono text-sm', isCorrect ? 'text-green-700' : 'text-red-700')}>
          {answer as string}
        </p>
      )
    case 'CODE':
      return (
        <pre className={cn('bg-gray-900 text-gray-100 p-3 rounded text-sm overflow-x-auto', isCorrect ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500')}>
          <code>{answer as string}</code>
        </pre>
      )
    default:
      return <p>{String(answer)}</p>
  }
}

function ResultSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex justify-between">
        <div className="h-8 bg-gray-200 rounded w-1/2" />
        <div className="h-8 bg-gray-200 rounded w-24" />
      </div>
      <div className="h-48 bg-gray-200 rounded-xl" />
      <div className="h-64 bg-gray-200 rounded-xl" />
    </div>
  )
}