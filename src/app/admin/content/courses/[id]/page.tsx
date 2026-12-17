'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Modal, ConfirmModal } from '@/components/ui/Modal'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs'
import { RichTextEditor } from '@/components/ui/RichTextEditor'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  EditIcon,
  TrashIcon,
  GripVerticalIcon,
  EyeIcon,
  SaveIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  VideoIcon,
  FileTextIcon,
  HelpCircleIcon,
} from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'
import { useToast } from '@/hooks/use-toast'
import { CourseEditorSidebar } from './CourseEditorSidebar'
import { CourseEditorMain } from './CourseEditorMain'
import { CourseMetadataForm } from './CourseMetadataForm'

interface Section {
  id: string
  title: string
  description: string
  order: number
  lessons: Lesson[]
}

interface Lesson {
  id: string
  title: string
  type: 'VIDEO' | 'TEXT' | 'QUIZ'
  content: string
  videoUrl: string
  duration: number
  order: number
}

interface CourseData {
  id: string
  title: string
  slug: string
  description: string
  categoryId: string
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
  thumbnailUrl: string
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  sections: Section[]
}

const LEVEL_OPTIONS = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
]

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'ARCHIVED', label: 'Archived' },
]

export default function CourseEditorPage() {
  const router = useRouter()
  const params = useParams()
  const courseId = params.id as string
  const isNew = courseId === 'new'
  const { addToast } = useToast()

  const [course, setCourse] = useState<CourseData>({
    id: '',
    title: '',
    slug: '',
    description: '',
    categoryId: '',
    level: 'BEGINNER',
    thumbnailUrl: '',
    status: 'DRAFT',
    sections: [],
  })
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null)
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletingSectionId, setDeletingSectionId] = useState<string | null>(null)
  const [deletingLessonId, setDeletingLessonId] = useState<string | null>(null)

  const fetchCourse = useCallback(async () => {
    if (isNew) {
      setLoading(false)
      return
    }
    try {
      const res = await fetch(`/api/admin/content/courses/${courseId}`)
      if (res.ok) {
        const data = await res.json()
        setCourse({
          id: data.course.id,
          title: data.course.title,
          slug: data.course.slug,
          description: data.course.description,
          categoryId: data.course.categoryId,
          level: data.course.level,
          thumbnailUrl: data.course.thumbnailUrl || '',
          status: data.course.status,
          sections: data.course.sections.map((s: any) => ({
            id: s.id,
            title: s.title,
            description: s.description,
            order: s.order,
            lessons: s.lessons.map((l: any) => ({
              id: l.id,
              title: l.title,
              type: l.type,
              content: l.content,
              videoUrl: l.videoUrl,
              duration: l.duration,
              order: l.order,
            })),
          })),
        })
        if (data.course.sections.length > 0) {
          setActiveSectionId(data.course.sections[0].id)
        }
      }
    } catch (error) {
      console.error('Failed to fetch course:', error)
      addToast({ type: 'error', title: 'Error', message: 'Failed to load course' })
    } finally {
      setLoading(false)
    }
  }, [courseId, isNew, addToast])

  useEffect(() => {
    fetchCourse()
  }, [fetchCourse])

  const handleSave = async (publish = false) => {
    setSaving(true)
    try {
      const data = {
        ...course,
        status: publish ? 'PUBLISHED' : course.status,
      }
      const res = await fetch(`/api/admin/content/courses/${isNew ? '' : courseId}`, {
        method: isNew ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (res.ok) {
        const result = await res.json()
        addToast({
          type: 'success',
          title: 'Course Saved',
          message: publish ? 'Course published successfully' : 'Course saved as draft',
        })
        if (isNew) {
          router.push(`/admin/content/courses/${result.course.id}`)
        } else {
          router.refresh()
        }
      } else {
        throw new Error('Save failed')
      }
    } catch {
      addToast({ type: 'error', title: 'Save Failed', message: 'Unable to save course' })
    } finally {
      setSaving(false)
    }
  }

  const addSection = () => {
    const newSection: Section = {
      id: `temp-${Date.now()}`,
      title: 'New Section',
      description: '',
      order: course.sections.length,
      lessons: [],
    }
    setCourse(prev => ({ ...prev, sections: [...prev.sections, newSection] }))
    setActiveSectionId(newSection.id)
  }

  const updateSection = (sectionId: string, updates: Partial<Section>) => {
    setCourse(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.id === sectionId ? { ...s, ...updates } : s),
    }))
  }

  const deleteSection = (sectionId: string) => {
    setDeletingSectionId(sectionId)
    setShowDeleteModal(true)
  }

  const confirmDeleteSection = () => {
    if (!deletingSectionId) return
    setCourse(prev => ({
      ...prev,
      sections: prev.sections.filter(s => s.id !== deletingSectionId),
    }))
    if (activeSectionId === deletingSectionId) {
      setActiveSectionId(course.sections.find(s => s.id !== deletingSectionId)?.id || null)
    }
    setShowDeleteModal(false)
    setDeletingSectionId(null)
  }

  const reorderSections = (sectionIds: string[]) => {
    setCourse(prev => ({
      ...prev,
      sections: sectionIds.map((id, index) => {
        const section = prev.sections.find(s => s.id === id)!
        return { ...section, order: index }
      }),
    }))
  }

  const addLesson = (sectionId: string, type: 'VIDEO' | 'TEXT' | 'QUIZ' = 'TEXT') => {
    const section = course.sections.find(s => s.id === sectionId)
    if (!section) return

    const newLesson: Lesson = {
      id: `temp-${Date.now()}`,
      title: 'New Lesson',
      type,
      content: '',
      videoUrl: '',
      duration: 0,
      order: section.lessons.length,
    }
    setCourse(prev => ({
      ...prev,
      sections: prev.sections.map(s =>
        s.id === sectionId ? { ...s, lessons: [...s.lessons, newLesson] } : s
      ),
    }))
    setActiveLessonId(newLesson.id)
  }

  const updateLesson = (sectionId: string, lessonId: string, updates: Partial<Lesson>) => {
    setCourse(prev => ({
      ...prev,
      sections: prev.sections.map(s =>
        s.id === sectionId
          ? { ...s, lessons: s.lessons.map(l => l.id === lessonId ? { ...l, ...updates } : l) }
          : s
      ),
    }))
  }

  const deleteLesson = (sectionId: string, lessonId: string) => {
    setDeletingLessonId(lessonId)
    setActiveSectionId(sectionId)
    setShowDeleteModal(true)
  }

  const confirmDeleteLesson = () => {
    if (!deletingLessonId || !activeSectionId) return
    setCourse(prev => ({
      ...prev,
      sections: prev.sections.map(s =>
        s.id === activeSectionId
          ? { ...s, lessons: s.lessons.filter(l => l.id !== deletingLessonId) }
          : s
      ),
    }))
    setShowDeleteModal(false)
    setDeletingLessonId(null)
  }

  const reorderLessons = (sectionId: string, lessonIds: string[]) => {
    setCourse(prev => ({
      ...prev,
      sections: prev.sections.map(s =>
        s.id === sectionId
          ? {
              ...s,
              lessons: lessonIds.map((id, index) => {
                const lesson = s.lessons.find(l => l.id === id)!
                return { ...lesson, order: index }
              }),
            }
          : s
      ),
    }))
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <a href="/admin/content/courses" className="text-xl font-bold text-gray-900">ERVION Admin</a>
              <span className="text-gray-300">/</span>
              <span className="text-gray-600">Content</span>
              <span className="text-gray-300">/</span>
              <span className="text-gray-600">Courses</span>
              <span className="text-gray-300">/</span>
              <span className="font-medium text-gray-900">{isNew ? 'New Course' : course.title}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={() => router.push('/admin/content/courses')}>
                ← Back
              </Button>
              <Button variant="outline" onClick={() => handleSave(false)} loading={saving}>
                <SaveIcon className="h-4 w-4 mr-1" />
                Save Draft
              </Button>
              <Button variant="primary" onClick={() => handleSave(true)} loading={saving}>
                <SaveIcon className="h-4 w-4 mr-1" />
                {course.status === 'PUBLISHED' ? 'Update' : 'Publish'}
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Tabs defaultValue="content" className="mb-6">
          <TabsList variant="pills" className="bg-white p-1 rounded-lg border border-gray-200 w-fit">
            <TabsTrigger value="metadata">Course Details</TabsTrigger>
            <TabsTrigger value="content">Course Content</TabsTrigger>
          </TabsList>

          <TabsContent value="metadata">
            <CourseMetadataForm
              course={course}
              onUpdate={setCourse}
              isNew={isNew}
            />
          </TabsContent>

          <TabsContent value="content">
            <div className="grid lg:grid-cols-4 gap-6">
              <div className="lg:col-span-1">
                <CourseEditorSidebar
                  sections={course.sections}
                  activeSectionId={activeSectionId}
                  activeLessonId={activeLessonId}
                  onSectionSelect={setActiveSectionId}
                  onLessonSelect={setActiveLessonId}
                  onAddSection={addSection}
                  onUpdateSection={updateSection as (sectionId: string, updates: Partial<import('@/lib/validation/course').Section>) => void}
                  onDeleteSection={deleteSection}
                  onAddLesson={addLesson}
                  onUpdateLesson={updateLesson as (sectionId: string, lessonId: string, updates: Partial<import('@/lib/validation/course').Lesson>) => void}
                  onDeleteLesson={deleteLesson}
                  onReorderSections={reorderSections}
                  onReorderLessons={reorderLessons}
                />
              </div>

              <div className="lg:col-span-3">
                <CourseEditorMain
                  course={course}
                  activeSectionId={activeSectionId}
                  activeLessonId={activeLessonId}
                  sections={course.sections}
                  onUpdateSection={updateSection as (sectionId: string, updates: Partial<import('@/lib/validation/course').Section>) => void}
                  onUpdateLesson={updateLesson as (sectionId: string, lessonId: string, updates: Partial<import('@/lib/validation/course').Lesson>) => void}
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <ConfirmModal
          isOpen={showDeleteModal}
          onClose={() => { setShowDeleteModal(false); setDeletingSectionId(null); setDeletingLessonId(null) }}
          onConfirm={deletingSectionId ? confirmDeleteSection : confirmDeleteLesson}
          title={deletingSectionId ? 'Delete Section' : 'Delete Lesson'}
          message={deletingSectionId
            ? 'Are you sure you want to delete this section? All lessons in this section will also be deleted.'
            : 'Are you sure you want to delete this lesson?'}
          confirmText="Delete"
          cancelText="Cancel"
          variant="danger"
        />
      </div>
    </div>
  )
}