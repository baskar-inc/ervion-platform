'use client'

import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { RichTextEditor } from '@/components/ui/RichTextEditor'
import { VideoIcon, FileTextIcon, HelpCircleIcon, ExternalLinkIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'
import { Section, Lesson } from '@/lib/validation/course'

interface CourseEditorMainProps {
  course: {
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
  activeSectionId: string | null
  activeLessonId: string | null
  sections: Section[]
  onUpdateSection: (sectionId: string, updates: Partial<Section>) => void
  onUpdateLesson: (sectionId: string, lessonId: string, updates: Partial<Lesson>) => void
}

const LESSON_TYPES = [
  { value: 'VIDEO', label: 'Video', icon: VideoIcon },
  { value: 'TEXT', label: 'Text', icon: FileTextIcon },
  { value: 'QUIZ', label: 'Quiz', icon: HelpCircleIcon },
] as const

export function CourseEditorMain({
  course,
  activeSectionId,
  activeLessonId,
  sections,
  onUpdateSection,
  onUpdateLesson,
}: CourseEditorMainProps) {
  if (!activeSectionId) {
    return (
      <Card className="h-full">
        <CardContent className="flex flex-col items-center justify-center h-full min-h-[400px] text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 20a3 3 0 01-3-3H3a1 1 0 010-2h4a3 3 0 012.83-4H6.23a2.011 2.011 0 010-4H10a2.011 2.011 0 010 4h-3.77a3 3 0 012.83 4H10a3 3 0 013 3h4a1 1 0 010 2h-4a3 3 0 01-3 3z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-1">No Section Selected</h3>
          <p className="text-gray-500">Select a section from the sidebar or create a new one to start editing</p>
        </CardContent>
      </Card>
    )
  }

  const activeSection = sections.find(s => s.id === activeSectionId)
  if (!activeSection) {
    return (
      <Card className="h-full">
        <CardContent className="flex flex-col items-center justify-center h-full min-h-[400px] text-center">
          <p className="text-gray-500">Section not found</p>
        </CardContent>
      </Card>
    )
  }

  const activeLesson = activeSection.lessons.find(l => l.id === activeLessonId)

  if (activeLessonId && !activeLesson) {
    return (
      <Card className="h-full">
        <CardContent className="flex flex-col items-center justify-center h-full min-h-[400px] text-center">
          <p className="text-gray-500">Lesson not found</p>
        </CardContent>
      </Card>
    )
  }

  if (!activeLessonId) {
    return (
      <Card className="h-full">
        <CardHeader className="border-b border-gray-200">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg">{activeSection.title}</CardTitle>
              <p className="text-sm text-gray-500 mt-1">Section {sections.findIndex(s => s.id === activeSectionId) + 1} of {sections.length}</p>
            </div>
            <Badge variant="outline" className="text-xs">
              {activeSection.lessons.length} lesson{activeSection.lessons.length !== 1 ? 's' : ''}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Section Title</label>
              <Input
                value={activeSection.title}
                onChange={(e) => onUpdateSection(activeSectionId, { title: e.target.value })}
                placeholder="Enter section title"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Section Description</label>
              <RichTextEditor
                value={activeSection.description ?? ''}
                onChange={(_, html) => onUpdateSection(activeSectionId, { description: html })}
                placeholder="Describe what this section covers..."
                maxChars={1000}
              />
            </div>

            <div>
              <h4 className="font-medium text-gray-900 mb-3">Lessons in this Section</h4>
              {activeSection.lessons.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-lg">
                  <p className="text-gray-500 mb-4">No lessons yet</p>
                  <p className="text-sm text-gray-400">Add lessons from the sidebar</p>
                </div>
              ) : (
                <ul className="space-y-2" role="list">
                  {activeSection.lessons.map((lesson, index) => {
                    const isVideo = !!lesson.videoUrl
                    const lessonType = isVideo ? 'VIDEO' : 'TEXT'
                    const typeColors = {
                      VIDEO: 'bg-red-100 text-red-700',
                      TEXT: 'bg-blue-100 text-blue-700',
                      QUIZ: 'bg-purple-100 text-purple-700',
                    }
                    const typeIcons = {
                      VIDEO: <VideoIcon className="h-5 w-5" />,
                      TEXT: <FileTextIcon className="h-5 w-5" />,
                      QUIZ: <HelpCircleIcon className="h-5 w-5" />,
                    }
                    const typeLabels = {
                      VIDEO: 'video',
                      TEXT: 'text',
                      QUIZ: 'quiz',
                    }

                    return (
                      <li key={lesson.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition-colors cursor-pointer">
                        <div className="flex items-center gap-4">
                          <span className="w-8 text-center text-gray-400 font-mono text-sm">{index + 1}</span>
                          <div className={cn('p-2 rounded', typeColors[lessonType])}>
                            {typeIcons[lessonType]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">{lesson.title}</p>
                            <p className="text-sm text-gray-500 capitalize">{typeLabels[lessonType]} lesson</p>
                          </div>
                          {isVideo && lesson.duration && lesson.duration > 0 && (
                            <span className="text-sm text-gray-500 font-mono">
                              {Math.floor(lesson.duration / 60)}:{String(lesson.duration % 60).padStart(2, '0')}
                            </span>
                          )}
                          <svg className="h-5 w-5 text-gray-300" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10.73 4.21a.75.75 0 01.02 1.06L7.06 10l3.69 3.73a.75.75 0 11-1.08 1.04l-4.5-4.5a.75.75 0 010-1.04l4.5-4.5a.75.75 0 011.04-.02z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Lesson editing mode - activeLesson is guaranteed to exist here due to early returns above
  const lesson = activeLesson!
  // Determine lesson type: VIDEO if videoUrl exists, otherwise check if there's a type field, default to TEXT
  const lessonType = (lesson as any).type === 'QUIZ' ? 'QUIZ' : (!!lesson.videoUrl ? 'VIDEO' : 'TEXT')
  const typeColors = {
    VIDEO: 'bg-red-100 text-red-700',
    TEXT: 'bg-blue-100 text-blue-700',
    QUIZ: 'bg-purple-100 text-purple-700',
  }
  const typeLabels = {
    VIDEO: 'video',
    TEXT: 'text',
    QUIZ: 'quiz',
  }

  return (
    <Card className="h-full">
      <CardHeader className="border-b border-gray-200">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={cn('p-2 rounded', typeColors[lessonType])}>
              {lessonType === 'VIDEO' && <VideoIcon className="h-5 w-5" />}
              {lessonType === 'TEXT' && <FileTextIcon className="h-5 w-5" />}
              {lessonType === 'QUIZ' && <HelpCircleIcon className="h-5 w-5" />}
            </div>
            <div>
              <CardTitle className="text-lg">{lesson.title}</CardTitle>
              <p className="text-sm text-gray-500">Lesson {activeSection.lessons.findIndex(l => l.id === activeLessonId) + 1} of {activeSection.lessons.length}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs capitalize">{lessonType.toLowerCase()}</Badge>
            <span className="text-xs text-gray-500">Lesson {activeSection.lessons.findIndex(l => l.id === activeLessonId) + 1} of {activeSection.lessons.length}</span>
            <span className="text-xs text-gray-500">Section {sections.findIndex(s => s.id === activeSectionId) + 1}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Lesson Title</label>
            <Input
              value={lesson.title}
              onChange={(e) => onUpdateLesson(activeSectionId, activeLessonId, { title: e.target.value })}
              placeholder="Enter lesson title"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Lesson Type</label>
            <Select
              value={lesson.type}
              onChange={(e) => onUpdateLesson(activeSectionId, activeLessonId, { type: e.target.value as 'VIDEO' | 'TEXT' | 'QUIZ' })}
              options={LESSON_TYPES.map(t => ({ value: t.value, label: t.label }))}
            />
          </div>

          {lessonType === 'VIDEO' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Video URL</label>
                <Input
                  value={lesson.videoUrl ?? ''}
                  onChange={(e) => onUpdateLesson(activeSectionId, activeLessonId, { videoUrl: e.target.value })}
                  placeholder="https://youtube.com/watch?v=... or https://vimeo.com/..."
                />
                <p className="text-sm text-gray-500 mt-1">Supported: YouTube, Vimeo embed URLs</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Duration (seconds)</label>
                <Input
                  type="number"
                  value={lesson.duration ?? 0}
                  onChange={(e) => onUpdateLesson(activeSectionId, activeLessonId, { duration: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                />
                <p className="text-sm text-gray-500 mt-1">Video duration in seconds (used for progress tracking)</p>
              </div>

              {lesson.videoUrl && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm font-medium text-gray-900 mb-2">Video Preview</p>
                  <div className="aspect-video bg-black rounded">
                    <iframe
                      src={getEmbedUrl(lesson.videoUrl)}
                      className="w-full h-full rounded"
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title={lesson.title}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {lessonType === 'TEXT' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Lesson Content</label>
              <RichTextEditor
                value={lesson.content}
                onChange={(_, html) => onUpdateLesson(activeSectionId, activeLessonId, { content: html })}
                placeholder="Write your lesson content here... Supports headings, lists, code blocks, images, and more."
                maxChars={50000}
              />
            </div>
          )}

          {lessonType === 'QUIZ' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Quiz Content</label>
              <RichTextEditor
                value={lesson.content}
                onChange={(_, html) => onUpdateLesson(activeSectionId, activeLessonId, { content: html })}
                placeholder="Describe the quiz, add questions, or provide instructions..."
                maxChars={10000}
              />
              <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> Quiz questions are managed separately in the Assessments section.
                  This content serves as the quiz introduction/instructions.
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Estimated Duration (seconds)</label>
            <Input
              type="number"
              value={lesson.duration ?? 0}
              onChange={(e) => onUpdateLesson(activeSectionId, activeLessonId, { duration: parseInt(e.target.value) || 0 })}
              placeholder="0"
            />
            <p className="text-sm text-gray-500 mt-1">Estimated time to complete this lesson</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function getEmbedUrl(url: string): string {
  const youtubeMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([^&\n?#]+)/)
  if (youtubeMatch) {
    return `https://www.youtube.com/embed/${youtubeMatch[1]}`
  }

  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/)
  if (vimeoMatch) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`
  }

  return url
}