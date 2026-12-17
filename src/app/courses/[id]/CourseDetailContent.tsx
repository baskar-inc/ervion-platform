'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/Accordion'
import { Progress } from '@/components/ui/Progress'
import { 
  ClockIcon, 
  UsersIcon, 
  BookOpenIcon, 
  AwardIcon, 
  PlayIcon, 
  LockIcon, 
  CheckIcon,
  ChevronRightIcon,
  ArrowRightIcon 
} from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'

interface Course {
  id: string
  title: string
  slug: string
  description: string
  thumbnailUrl: string | null
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
  duration: number | null
  isPublished: boolean
  category: { id: string; name: string; slug: string } | null
  sections: Section[]
  assessments: Assessment[]
  enrollmentCount: number
  createdAt: string
  updatedAt: string
}

interface Section {
  id: string
  title: string
  description: string | null
  sortOrder: number
  lessons: Lesson[]
}

interface Lesson {
  id: string
  title: string
  content: string
  videoUrl: string | null
  videoProvider: 'YOUTUBE' | 'VIMEO' | null
  duration: number | null
  sortOrder: number
  isFree: boolean
}

interface Assessment {
  id: string
  title: string
  description: string | null
  type: 'QUIZ' | 'ASSIGNMENT'
  passingScore: number
  timeLimit: number | null
  sortOrder: number
}

interface EnrollmentStatus {
  enrolled: boolean
  progress: number
  lessonProgress: { lessonId: string; completed: boolean }[]
}

export function CourseDetailContent({ courseId }: { courseId: string }) {
  const router = useRouter()
  const [course, setCourse] = useState<Course | null>(null)
  const [enrollment, setEnrollment] = useState<EnrollmentStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [enrolling, setEnrolling] = useState(false)
  const [expandedSections, setExpandedSections] = useState<string[]>([])
  
  const fetchCourse = async () => {
    try {
      const res = await fetch(`/api/courses/${courseId}`)
      if (res.ok) {
        const data = await res.json()
        setCourse(data.course)
        if (data.course.sections.length > 0) {
          setExpandedSections([data.course.sections[0].id])
        }
      } else if (res.status === 404) {
        router.push('/courses')
      }
    } catch (error) {
      console.error('Failed to fetch course:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const fetchEnrollment = async () => {
    try {
      const res = await fetch(`/api/enrollments/${courseId}/progress`)
      if (res.ok) {
        const data = await res.json()
        setEnrollment({
          enrolled: true,
          progress: data.stats.percentage,
          lessonProgress: data.lessonProgress,
        })
      } else if (res.status === 404) {
        setEnrollment({ enrolled: false, progress: 0, lessonProgress: [] })
      }
    } catch (error) {
      console.error('Failed to fetch enrollment:', error)
    }
  }
  
  const handleEnroll = async () => {
    setEnrolling(true)
    try {
      const res = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId }),
      })
      
      if (res.ok) {
        await fetchEnrollment()
        router.push(`/learn/${courseId}`)
      }
    } catch (error) {
      console.error('Failed to enroll:', error)
    } finally {
      setEnrolling(false)
    }
  }
  
  const handleContinueLearning = () => {
    router.push(`/learn/${courseId}`)
  }
  
  const isLessonCompleted = (lessonId: string) => {
    return enrollment?.lessonProgress.some(lp => lp.lessonId === lessonId && lp.completed) ?? false
  }
  
  const isLessonFree = (lesson: Lesson) => {
    return Boolean(lesson.isFree) || Boolean(enrollment?.enrolled)
  }
  
  const levelColors = {
    BEGINNER: 'bg-green-100 text-green-800',
    INTERMEDIATE: 'bg-yellow-100 text-yellow-800',
    ADVANCED: 'bg-red-100 text-red-800',
  }
  
  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'N/A'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }
  
  if (loading) {
    return <CourseDetailSkeleton />
  }
  
  if (!course) {
    return (
      <div className="text-center py-16">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Course not found</h2>
        <Button variant="outline" onClick={() => router.push('/courses')}>
          Browse Courses
        </Button>
      </div>
    )
  }
  
  const totalLessons = course.sections.flatMap(s => s.lessons).length
  const completedLessons = enrollment?.lessonProgress.filter(lp => lp.completed).length ?? 0
  
  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="grid lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-6">
          {/* Thumbnail */}
          {course.thumbnailUrl && (
            <div className="relative aspect-video rounded-xl overflow-hidden bg-gray-100">
              <img
                src={course.thumbnailUrl}
                alt={course.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          
          {/* Title & Meta */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {course.category && (
                <Badge variant="secondary">{course.category.name}</Badge>
              )}
              <Badge className={cn(levelColors[course.level])}>
                {course.level.charAt(0) + course.level.slice(1).toLowerCase()}
              </Badge>
              {course.isPublished && (
                <Badge variant="success">Published</Badge>
              )}
            </div>
            
            <h1 className="text-3xl font-bold text-gray-900">{course.title}</h1>
            
            <p className="text-gray-600 text-lg leading-relaxed">{course.description}</p>
            
            <div className="flex flex-wrap items-center gap-6 text-sm text-gray-500">
              {course.duration && (
                <span className="flex items-center gap-1.5">
                  <ClockIcon className="h-5 w-5" />
                  {formatDuration(course.duration)}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <BookOpenIcon className="h-5 w-5" />
                {totalLessons} lessons
              </span>
              <span className="flex items-center gap-1.5">
                <UsersIcon className="h-5 w-5" />
                {course.enrollmentCount} students
              </span>
              {course.assessments.length > 0 && (
                <span className="flex items-center gap-1.5">
                  <AwardIcon className="h-5 w-5" />
                  {course.assessments.length} assessment{course.assessments.length > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
          
          {/* Curriculum */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpenIcon className="h-6 w-6" />
                Course Curriculum
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <Accordion type="multiple" className="space-y-2">
                {course.sections.map((section, sectionIndex) => (
                  <AccordionItem key={section.id} value={section.id} className="border border-gray-200 rounded-lg overflow-hidden">
                    <AccordionTrigger className="px-4 py-3">
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-gray-500">
                            Section {sectionIndex + 1}
                          </span>
                          <h4 className="font-medium text-gray-900">{section.title}</h4>
                        </div>
                        <span className="text-sm text-gray-500">
                          {section.lessons.length} lesson{section.lessons.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-4">
                      <div className="space-y-2 pt-2 border-t border-gray-100">
                        {section.lessons.map((lesson, lessonIndex) => (
                          <LessonRow
                            key={lesson.id}
                            lesson={lesson}
                            index={lessonIndex}
                            completed={isLessonCompleted(lesson.id)}
                            free={isLessonFree(lesson)}
                            enrolled={!!enrollment?.enrolled}
                            onClick={() => {
                              if (isLessonFree(lesson) || enrollment?.enrolled) {
                                router.push(`/learn/${courseId}/${lesson.id}`)
                              }
                            }}
                          />
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </div>
        
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <Card className="sticky top-24">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Enrollment</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              {enrollment?.enrolled ? (
                <>
                  <Progress value={enrollment.progress} showLabel className="mb-2" />
                  <Button className="w-full" size="lg" onClick={handleContinueLearning}>
                    <ArrowRightIcon className="h-4 w-4" />
                    Continue Learning
                  </Button>
                  <p className="text-sm text-gray-500 text-center">
                    {completedLessons} of {totalLessons} lessons completed
                  </p>
                </>
              ) : (
                <Button className="w-full" size="lg" onClick={handleEnroll} loading={enrolling}>
                  {enrolling ? 'Enrolling...' : 'Enroll Now'}
                </Button>
              )}
              
              <div className="border-t pt-4 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Duration</span>
                  <span className="font-medium">{course.duration ? formatDuration(course.duration) : 'Self-paced'}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Lessons</span>
                  <span className="font-medium">{totalLessons}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Assessments</span>
                  <span className="font-medium">{course.assessments.length}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Certificate</span>
                  <span className="font-medium">Yes</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function LessonRow({ 
  lesson, 
  index, 
  completed, 
  free, 
  enrolled,
  onClick 
}: { 
  lesson: Lesson
  index: number
  completed: boolean
  free: boolean
  enrolled: boolean
  onClick: () => void
}) {
  const isLocked = !free && !enrolled
  
  return (
    <button
      onClick={onClick}
      disabled={isLocked}
      className={cn(
        'w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors',
        'hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1',
        isLocked && 'opacity-50 cursor-not-allowed',
        completed && 'bg-green-50'
      )}
    >
      <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium">
        {completed ? (
          <CheckIcon className="h-5 w-5 text-green-600" />
        ) : isLocked ? (
          <LockIcon className="h-5 w-5 text-gray-400" />
        ) : lesson.videoUrl ? (
          <PlayIcon className="h-5 w-5 text-indigo-600" />
        ) : (
          <span className="text-gray-400">{index + 1}</span>
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-900 truncate">{lesson.title}</p>
        <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
          {lesson.videoUrl && (
            <span className="flex items-center gap-1">
              <PlayIcon className="h-3 w-3" />
              Video
            </span>
          )}
          {lesson.duration && (
            <span className="flex items-center gap-1">
              <ClockIcon className="h-3 w-3" />
              {formatDuration(lesson.duration)}
            </span>
          )}
          {lesson.isFree && (
            <Badge variant="outline" className="text-xs">Free Preview</Badge>
          )}
          {isLocked && (
            <Badge variant="outline" className="text-xs">Locked</Badge>
          )}
        </div>
      </div>
      
      <ChevronRightIcon className="h-5 w-5 text-gray-400" />
    </button>
  )
}

function formatDuration(seconds: number | null) {
  if (!seconds) return 'N/A'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

function CourseDetailSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <div className="aspect-video bg-gray-200 rounded-xl" />
          <div className="space-y-3">
            <div className="h-8 bg-gray-200 rounded w-1/2" />
            <div className="h-6 bg-gray-200 rounded w-1/3" />
            <div className="h-4 bg-gray-200 rounded w-3/4" />
          </div>
          <div className="border-t pt-6 space-y-4">
            <div className="h-6 bg-gray-200 rounded w-1/4" />
            <div className="space-y-3">
              <div className="h-12 bg-gray-200 rounded" />
              <div className="h-12 bg-gray-200 rounded" />
              <div className="h-12 bg-gray-200 rounded" />
            </div>
          </div>
        </div>
        <div className="lg:col-span-1">
          <div className="h-96 bg-gray-200 rounded-xl border" />
        </div>
      </div>
    </div>
  )
}