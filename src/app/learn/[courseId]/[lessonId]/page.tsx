'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Progress } from '@/components/ui/Progress'
import { 
  PlayIcon, 
  ChevronLeftIcon, 
  ChevronRightIcon, 
  CheckIcon, 
  CheckCircleIcon,
  ClockIcon,
  BookOpenIcon
} from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'

interface LessonPageProps {
  params: Promise<{ courseId: string; lessonId: string }>
}

export default function LessonPage({ params }: LessonPageProps) {
  const router = useRouter()
  const { courseId, lessonId } = useParams()
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [course, setCourse] = useState<CourseData | null>(null)
  const [loading, setLoading] = useState(true)
  const [markingComplete, setMarkingComplete] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [videoLoaded, setVideoLoaded] = useState(false)
  
  const fetchData = useCallback(async () => {
    try {
      const [courseRes, lessonRes] = await Promise.all([
        fetch(`/api/enrollments/${courseId}/progress`),
        fetch(`/api/courses/${courseId}/sections/${lessonId}`), // We'll need to find which section contains this lesson
      ])
      
      if (!courseRes.ok) {
        router.push('/courses')
        return
      }
      
      const courseData = await courseRes.json()
      setCourse(courseData)
      
      // Find the lesson in course sections
      const foundLesson = courseData.sections.flatMap((s: Section) => s.lessons).find((l: Lesson) => l.id === lessonId)
      if (foundLesson) {
        setLesson(foundLesson)
        setCompleted(courseData.enrollment.lessonProgress.some((lp: any) => lp.lessonId === lessonId && lp.completed))
      }
    } catch (error) {
      console.error('Failed to fetch lesson:', error)
    } finally {
      setLoading(false)
    }
  }, [courseId, lessonId, router])
  
  useEffect(() => {
    fetchData()
  }, [fetchData])
  
  const handleMarkComplete = async () => {
    if (!lesson) return
    setMarkingComplete(true)
    try {
      const res = await fetch(`/api/enrollments/${courseId}/progress`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId: lesson.id, completed: true }),
      })
      
      if (res.ok) {
        setCompleted(true)
        // Auto-advance to next lesson
        const nextLesson = getNextLesson()
        if (nextLesson) {
          router.push(`/learn/${courseId}/${nextLesson.id}`)
          router.refresh()
        } else {
          router.push(`/courses/${courseId}`)
          router.refresh()
        }
      }
    } catch (error) {
      console.error('Failed to mark complete:', error)
    } finally {
      setMarkingComplete(false)
    }
  }
  
  const getNextLesson = (): Lesson | null => {
    if (!course || !lesson) return null
    const allLessons = course.sections.flatMap(s => s.lessons)
    const currentIndex = allLessons.findIndex(l => l.id === lesson.id)
    return allLessons[currentIndex + 1] || null
  }
  
  const getPrevLesson = (): Lesson | null => {
    if (!course || !lesson) return null
    const allLessons = course.sections.flatMap(s => s.lessons)
    const currentIndex = allLessons.findIndex(l => l.id === lesson.id)
    return allLessons[currentIndex - 1] || null
  }
  
  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'N/A'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }
  
  const getVideoEmbedUrl = (url: string | null, provider: 'YOUTUBE' | 'VIMEO' | null) => {
    if (!url) return null
    
    if (provider === 'YOUTUBE') {
      // Extract video ID from various YouTube URL formats
      const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
        /youtube\.com\/v\/([^&\n?#]+)/,
      ]
      for (const pattern of patterns) {
        const match = url.match(pattern)
        if (match) return `https://www.youtube.com/embed/${match[1]}`
      }
    } else if (provider === 'VIMEO') {
      const match = url.match(/vimeo\.com\/(\d+)/)
      if (match) return `https://player.vimeo.com/video/${match[1]}`
    }
    return null
  }
  
  const embedUrl = lesson?.videoUrl ? getVideoEmbedUrl(lesson.videoUrl, lesson.videoProvider) : null
  
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="aspect-video bg-gray-200 rounded-xl" />
          <div className="h-8 bg-gray-200 rounded w-3/4" />
          <div className="h-4 bg-gray-200 rounded w-1/2" />
          <div className="h-32 bg-gray-200 rounded" />
        </div>
      </div>
    )
  }
  
  if (!lesson) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Lesson not found</h2>
        <Button variant="outline" onClick={() => router.push(`/courses/${courseId}`)}>
          Back to Course
        </Button>
      </div>
    )
  }
  
  const prevLesson = getPrevLesson()
  const nextLesson = getNextLesson()
  
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Lesson Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-sm text-gray-500 mb-2" aria-label="Breadcrumb">
            <a href={`/courses/${courseId}`} className="hover:text-gray-700">Course</a>
            <ChevronRightIcon className="h-4 w-4" />
            <span className="truncate max-w-[200px]">{course?.title}</span>
            <ChevronRightIcon className="h-4 w-4" />
            <span className="text-indigo-600 font-medium truncate max-w-[200px]">{lesson.title}</span>
          </nav>
          <h1 className="text-2xl font-bold text-gray-900">{lesson.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          {lesson.duration && (
            <span className="flex items-center gap-1.5 text-sm text-gray-500 px-3 py-1.5 bg-gray-50 rounded-lg">
              <ClockIcon className="h-4 w-4" />
              {formatDuration(lesson.duration)}
            </span>
          )}
        </div>
      </div>
      
      {/* Video Player */}
      {embedUrl && (
        <div className="aspect-video bg-black rounded-xl overflow-hidden relative">
          <iframe
            src={`${embedUrl}?rel=0&modestbranding=1&playsinline=1`}
            title={lesson.title}
            className="w-full h-full"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            onLoad={() => setVideoLoaded(true)}
          />
          {!videoLoaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900/50">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-white border-t-transparent" />
            </div>
          )}
        </div>
      )}
      
      {/* Lesson Content */}
      <Card>
        <CardContent className="pt-6">
          {lesson.content ? (
            <div className="prose prose-indigo max-w-none text-gray-700">
              {renderMarkdown(lesson.content)}
            </div>
          ) : (
            <p className="text-gray-500">No content available for this lesson.</p>
          )}
        </CardContent>
      </Card>
      
      {/* Navigation & Actions */}
      <div className="flex items-center justify-between gap-4 pt-4 border-t border-gray-200">
        <Button
          variant="outline"
          onClick={() => prevLesson && router.push(`/learn/${courseId}/${prevLesson.id}`)}
          disabled={!prevLesson}
          className="flex items-center gap-2"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Previous
        </Button>
        
        <div className="flex-1" />
        
        {!completed ? (
          <Button
            onClick={handleMarkComplete}
            loading={markingComplete}
            className="flex items-center gap-2"
            size="lg"
          >
            {completed ? <CheckCircleIcon className="h-4 w-4" /> : <CheckIcon className="h-4 w-4" />}
            {markingComplete ? 'Marking...' : completed ? 'Completed' : 'Mark Complete'}
          </Button>
        ) : (
          <Button variant="secondary" className="flex items-center gap-2" disabled>
            <CheckCircleIcon className="h-4 w-4 text-green-600" />
            <span className="text-green-700">Completed</span>
          </Button>
        )}
        
        <div className="flex-1" />
        
        <Button
          variant="outline"
          onClick={() => nextLesson && router.push(`/learn/${courseId}/${nextLesson.id}`)}
          disabled={!nextLesson}
          className="flex items-center gap-2"
        >
          Next
          <ChevronRightIcon className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

// Simple markdown renderer for basic formatting
function renderMarkdown(content: string) {
  // This is a very basic implementation - in production use a proper markdown library
  return (
    <div dangerouslySetInnerHTML={{ __html: 
      content
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code class="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono">$1</code>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>')
        .replace(/^/, '<p>')
        .replace(/$/, '</p>')
    }} />
  )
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

interface Section {
  id: string
  title: string
  description: string | null
  sortOrder: number
  lessons: Lesson[]
}

interface CourseData {
  id: string
  title: string
  slug: string
  sections: Section[]
  enrollment: {
    progress: number
    lessonProgress: { lessonId: string; completed: boolean }[]
  }
}