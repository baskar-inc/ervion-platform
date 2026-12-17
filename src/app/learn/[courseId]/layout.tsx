'use client'

import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { MenuIcon, XIcon, ChevronDownIcon, ChevronRightIcon, CheckIcon, LockIcon, PlayIcon, BookOpenIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'

interface LearnLayoutProps {
  children: React.ReactNode
  params: Promise<{ courseId: string }>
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

interface Section {
  id: string
  title: string
  sortOrder: number
  lessons: Lesson[]
}

interface Lesson {
  id: string
  title: string
  videoUrl: string | null
  videoProvider: 'YOUTUBE' | 'VIMEO' | null
  duration: number | null
  sortOrder: number
  isFree: boolean
}

export default async function LearnLayout({ children, params }: LearnLayoutProps) {
  const { courseId } = await params
  
  return (
    <LearnLayoutClient courseId={courseId}>
      {children}
    </LearnLayoutClient>
  )
}

function LearnLayoutClient({ courseId, children }: { courseId: string; children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [course, setCourse] = useState<CourseData | null>(null)
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [expandedSections, setExpandedSections] = useState<string[]>([])
  const [currentLessonId, setCurrentLessonId] = useState<string | null>(null)
  
  useEffect(() => {
    fetchCourse()
  }, [courseId])
  
  useEffect(() => {
    // Extract lesson ID from URL
    const segments = pathname.split('/')
    const lessonId = segments[segments.length - 1]
    if (lessonId && lessonId !== courseId) {
      setCurrentLessonId(lessonId)
    }
  }, [pathname, courseId])
  
  const fetchCourse = async () => {
    try {
      const res = await fetch(`/api/enrollments/${courseId}/progress`)
      if (res.ok) {
        const data = await res.json()
        setCourse(data)
        if (data.sections.length > 0) {
          setExpandedSections([data.sections[0].id])
        }
      } else {
        router.push('/courses')
      }
    } catch (error) {
      console.error('Failed to fetch course:', error)
      router.push('/courses')
    } finally {
      setLoading(false)
    }
  }
  
  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => 
      prev.includes(sectionId) 
        ? prev.filter(id => id !== sectionId)
        : [...prev, sectionId]
    )
  }
  
  const isLessonCompleted = (lessonId: string) => {
    return course?.enrollment.lessonProgress.some(lp => lp.lessonId === lessonId && lp.completed) ?? false
  }
  
  const isLessonFree = (lesson: Lesson) => {
    return lesson.isFree
  }
  
  const isLessonLocked = (lesson: Lesson) => {
    return !isLessonFree(lesson)
  }
  
  const getLessonStatus = (lesson: Lesson) => {
    if (isLessonCompleted(lesson.id)) return 'completed'
    if (lesson.id === currentLessonId) return 'current'
    if (isLessonLocked(lesson)) return 'locked'
    return 'available'
  }
  
  const formatDuration = (seconds: number | null) => {
    if (!seconds) return ''
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    )
  }
  
  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Course not found</h2>
          <a href="/courses" className="text-indigo-600 hover:text-indigo-500">Browse Courses</a>
        </div>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}
      
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-gray-200 transform transition-transform duration-300 lg:relative lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Course navigation"
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 lg:hidden">
            <h2 className="font-semibold text-gray-900 truncate">{course.title}</h2>
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100"
              aria-label="Close sidebar"
            >
              <XIcon className="h-6 w-6" />
            </button>
          </div>
          
          {/* Progress bar */}
          <div className="p-4 border-b border-gray-200 bg-gray-50 lg:bg-transparent lg:border-b lg:border-t lg:border-l lg:rounded-none">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Course Progress</span>
              <span className="text-sm font-semibold text-indigo-600">{course.enrollment.progress}%</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${course.enrollment.progress}%` }}
              />
            </div>
          </div>
          
          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4" aria-label="Course sections">
            <ul className="space-y-3" role="list">
              {course.sections.map((section, sectionIndex) => (
                <li key={section.id}>
                  <button
                    onClick={() => toggleSection(section.id)}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 text-left rounded-lg transition-colors',
                      'hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500'
                    )}
                    aria-expanded={expandedSections.includes(section.id)}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BookOpenIcon className="h-5 w-5 text-gray-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {section.title}
                        </p>
                        <p className="text-xs text-gray-500">
                          {section.lessons.length} lessons
                        </p>
                      </div>
                    </div>
                    <ChevronDownIcon 
                      className={cn(
                        'h-4 w-4 text-gray-400 flex-shrink-0 transition-transform',
                        expandedSections.includes(section.id) && 'rotate-180'
                      )} 
                    />
                  </button>
                  
                  {expandedSections.includes(section.id) && (
                    <ul className="mt-2 ml-8 space-y-1" role="list">
                      {section.lessons.map((lesson, lessonIndex) => {
                        const status = getLessonStatus(lesson)
                        const isCurrent = lesson.id === currentLessonId
                        
                        return (
                          <li key={lesson.id}>
                            <Link
                              href={`/learn/${courseId}/${lesson.id}`}
                              className={cn(
                                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                                'hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500',
                                isCurrent && 'bg-indigo-50 text-indigo-700',
                                status === 'locked' && 'text-gray-400 cursor-not-allowed',
                                status === 'completed' && 'text-green-700'
                              )}
                              aria-current={isCurrent ? 'page' : undefined}
                            >
                              <div className={cn(
                                'flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium',
                                status === 'completed' && 'bg-green-100 text-green-600',
                                status === 'current' && 'bg-indigo-100 text-indigo-600',
                                status === 'locked' && 'bg-gray-100 text-gray-400',
                                status === 'available' && 'bg-gray-100 text-gray-400'
                              )}>
                                {status === 'completed' && <CheckIcon className="h-4 w-4" />}
                                {status === 'locked' && <LockIcon className="h-4 w-4" />}
                                {status === 'current' && <PlayIcon className="h-4 w-4" />}
                                {status === 'available' && <span>{lessonIndex + 1}</span>}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="truncate font-medium">{lesson.title}</p>
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                  {lesson.videoUrl && (
                                    <span className="flex items-center gap-1">
                                      <PlayIcon className="h-3 w-3" />
                                      Video
                                    </span>
                                  )}
                                  {lesson.duration && (
                                    <span>{formatDuration(lesson.duration)}</span>
                                  )}
                                  {lesson.isFree && (
                                    <span className="px-1.5 py-0.5 text-[10px] bg-green-100 text-green-700 rounded">Free</span>
                                  )}
                                </div>
                              </div>
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </aside>
      
      {/* Main content */}
      <div className="lg:pl-72">
        {/* Mobile header */}
        <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-gray-200">
          <div className="flex items-center justify-between h-16 px-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100"
              aria-label="Open sidebar"
            >
              <MenuIcon className="h-6 w-6" />
            </button>
            <h1 className="font-semibold text-gray-900 truncate flex-1 px-4">{course.title}</h1>
            <div className="w-10" />
          </div>
          <div className="px-4 pb-4 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Progress</span>
              <span className="text-sm font-semibold text-indigo-600">{course.enrollment.progress}%</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${course.enrollment.progress}%` }}
              />
            </div>
          </div>
        </div>
        
        {/* Page content */}
        <main className="p-4 lg:p-6" role="main">
          {children}
        </main>
      </div>
    </div>
  )
}