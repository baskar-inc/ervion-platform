'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import {
  PlusIcon,
  EditIcon,
  TrashIcon,
  GripVerticalIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  VideoIcon,
  FileTextIcon,
  HelpCircleIcon,
  ArrowUpIcon,
  ArrowDownIcon,
} from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'
import { Section, Lesson } from '@/lib/validation/course'

interface CourseEditorSidebarProps {
  sections: Section[]
  activeSectionId: string | null
  activeLessonId: string | null
  onSectionSelect: (id: string | null) => void
  onLessonSelect: (id: string | null) => void
  onAddSection: () => void
  onUpdateSection: (sectionId: string, updates: Partial<Section>) => void
  onDeleteSection: (sectionId: string) => void
  onAddLesson: (sectionId: string, type: 'VIDEO' | 'TEXT' | 'QUIZ') => void
  onUpdateLesson: (sectionId: string, lessonId: string, updates: Partial<Lesson>) => void
  onDeleteLesson: (sectionId: string, lessonId: string) => void
  onReorderSections: (sectionIds: string[]) => void
  onReorderLessons: (sectionId: string, lessonIds: string[]) => void
}

const LESSON_TYPE_ICONS = {
  VIDEO: VideoIcon,
  TEXT: FileTextIcon,
  QUIZ: HelpCircleIcon,
}

const LESSON_TYPE_COLORS = {
  VIDEO: 'bg-red-100 text-red-700',
  TEXT: 'bg-blue-100 text-blue-700',
  QUIZ: 'bg-purple-100 text-purple-700',
}

export function CourseEditorSidebar({
  sections,
  activeSectionId,
  activeLessonId,
  onSectionSelect,
  onLessonSelect,
  onAddSection,
  onUpdateSection,
  onDeleteSection,
  onAddLesson,
  onUpdateLesson,
  onDeleteLesson,
  onReorderSections,
  onReorderLessons,
}: CourseEditorSidebarProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(sections.map(s => s.id))
  )
  const [draggingSectionId, setDraggingSectionId] = useState<string | null>(null)
  const [draggingLessonId, setDraggingLessonId] = useState<string | null>(null)
  const [draggingLessonSectionId, setDraggingLessonSectionId] = useState<string | null>(null)

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev)
      if (next.has(sectionId)) next.delete(sectionId)
      else next.add(sectionId)
      return next
    })
  }

  const handleSectionDragStart = (e: React.DragEvent, sectionId: string) => {
    setDraggingSectionId(sectionId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleSectionDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleSectionDrop = (e: React.DragEvent, targetSectionId: string) => {
    e.preventDefault()
    if (draggingSectionId && draggingSectionId !== targetSectionId) {
      const newOrder = sections.map(s => s.id)
      const fromIndex = newOrder.indexOf(draggingSectionId)
      const toIndex = newOrder.indexOf(targetSectionId)
      newOrder.splice(fromIndex, 1)
      newOrder.splice(toIndex, 0, draggingSectionId)
      onReorderSections(newOrder)
    }
    setDraggingSectionId(null)
  }

  const handleSectionDragEnd = () => {
    setDraggingSectionId(null)
  }

  const handleLessonDragStart = (e: React.DragEvent, sectionId: string, lessonId: string) => {
    setDraggingLessonId(lessonId)
    setDraggingLessonSectionId(sectionId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleLessonDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleLessonDrop = (e: React.DragEvent, targetLessonId: string, sectionId: string) => {
    e.preventDefault()
    if (draggingLessonId && draggingLessonId !== targetLessonId && draggingLessonSectionId === sectionId) {
      const section = sections.find(s => s.id === sectionId)
      if (section) {
        const newOrder = section.lessons.map(l => l.id)
        const fromIndex = newOrder.indexOf(draggingLessonId)
        const toIndex = newOrder.indexOf(targetLessonId)
        newOrder.splice(fromIndex, 1)
        newOrder.splice(toIndex, 0, draggingLessonId)
        onReorderLessons(sectionId, newOrder)
      }
    }
    setDraggingLessonId(null)
    setDraggingLessonSectionId(null)
  }

  const handleLessonDragEnd = () => {
    setDraggingLessonId(null)
    setDraggingLessonSectionId(null)
  }

  const moveSection = (sectionId: string, direction: 'up' | 'down') => {
    const index = sections.findIndex(s => s.id === sectionId)
    if (direction === 'up' && index > 0) {
      const newOrder = [...sections.map(s => s.id)]
      ;[newOrder[index], newOrder[index - 1]] = [newOrder[index - 1], newOrder[index]]
      onReorderSections(newOrder)
    } else if (direction === 'down' && index < sections.length - 1) {
      const newOrder = [...sections.map(s => s.id)]
      ;[newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]]
      onReorderSections(newOrder)
    }
  }

  const moveLesson = (sectionId: string, lessonId: string, direction: 'up' | 'down') => {
    const section = sections.find(s => s.id === sectionId)
    if (!section) return
    const index = section.lessons.findIndex(l => l.id === lessonId)
    if (direction === 'up' && index > 0) {
      const newOrder = [...section.lessons.map(l => l.id)]
      ;[newOrder[index], newOrder[index - 1]] = [newOrder[index - 1], newOrder[index]]
      onReorderLessons(sectionId, newOrder)
    } else if (direction === 'down' && index < section.lessons.length - 1) {
      const newOrder = [...section.lessons.map(l => l.id)]
      ;[newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]]
      onReorderLessons(sectionId, newOrder)
    }
  }

  return (
    <Card className="h-fit sticky top-24">
      <CardContent className="p-4">
        <Button className="w-full mb-4" variant="outline" onClick={onAddSection}>
          <PlusIcon className="h-4 w-4 mr-2" />
          Add Section
        </Button>

        {sections.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p className="mb-2">No sections yet</p>
            <p className="text-sm">Click "Add Section" to get started</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sections.map((section, sectionIndex) => (
              <SectionItem
                key={section.id}
                section={section}
                sectionIndex={sectionIndex}
                isActive={activeSectionId === section.id}
                isExpanded={expandedSections.has(section.id)}
                isDragging={draggingSectionId === section.id}
                onSelect={() => onSectionSelect(section.id)}
                onToggleExpand={() => toggleSection(section.id)}
                onUpdateTitle={(title) => onUpdateSection(section.id, { title })}
                onUpdateDescription={(description) => onUpdateSection(section.id, { description })}
                onDelete={() => onDeleteSection(section.id)}
                onMoveUp={() => moveSection(section.id, 'up')}
                onMoveDown={() => moveSection(section.id, 'down')}
                onDragStart={(e) => handleSectionDragStart(e, section.id)}
                onDragOver={handleSectionDragOver}
                onDrop={(e) => handleSectionDrop(e, section.id)}
                onDragEnd={handleSectionDragEnd}
                lessons={section.lessons}
                activeLessonId={activeLessonId}
                onLessonSelect={onLessonSelect}
                onAddLesson={(type) => onAddLesson(section.id, type)}
                onUpdateLesson={(lessonId, updates) => onUpdateLesson(section.id, lessonId, updates)}
                onDeleteLesson={(lessonId) => onDeleteLesson(section.id, lessonId)}
                onMoveLessonUp={(lessonId) => moveLesson(section.id, lessonId, 'up')}
                onMoveLessonDown={(lessonId) => moveLesson(section.id, lessonId, 'down')}
                onLessonDragStart={handleLessonDragStart}
                onLessonDragOver={handleLessonDragOver}
                onLessonDrop={(e, targetLessonId) => handleLessonDrop(e, targetLessonId, section.id)}
                onLessonDragEnd={handleLessonDragEnd}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

interface SectionItemProps {
  section: Section
  sectionIndex: number
  isActive: boolean
  isExpanded: boolean
  isDragging: boolean
  onSelect: () => void
  onToggleExpand: () => void
  onUpdateTitle: (title: string) => void
  onUpdateDescription: (description: string) => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onDragStart: (e: React.DragEvent) => void
  onDragOver: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
  onDragEnd: () => void
  lessons: Lesson[]
  activeLessonId: string | null
  onLessonSelect: (id: string | null) => void
  onAddLesson: (type: 'VIDEO' | 'TEXT' | 'QUIZ') => void
  onUpdateLesson: (lessonId: string, updates: Partial<Lesson>) => void
  onDeleteLesson: (lessonId: string) => void
  onMoveLessonUp: (lessonId: string) => void
  onMoveLessonDown: (lessonId: string) => void
  onLessonDragStart: (e: React.DragEvent, sectionId: string, lessonId: string) => void
  onLessonDragOver: (e: React.DragEvent) => void
  onLessonDrop: (e: React.DragEvent, targetLessonId: string, sectionId: string) => void
  onLessonDragEnd: () => void
}

function SectionItem({
  section,
  sectionIndex,
  isActive,
  isExpanded,
  isDragging,
  onSelect,
  onToggleExpand,
  onUpdateTitle,
  onUpdateDescription,
  onDelete,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  lessons,
  activeLessonId,
  onLessonSelect,
  onAddLesson,
  onUpdateLesson,
  onDeleteLesson,
  onMoveLessonUp,
  onMoveLessonDown,
  onLessonDragStart,
  onLessonDragOver,
  onLessonDrop,
  onLessonDragEnd,
}: SectionItemProps) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleInput, setTitleInput] = useState(section.title)
  const [editingDescription, setEditingDescription] = useState(false)
  const [descriptionInput, setDescriptionInput] = useState(section.description ?? '')

  const handleTitleSave = () => {
    onUpdateTitle(titleInput)
    setEditingTitle(false)
  }

  const handleDescriptionSave = () => {
    onUpdateDescription(descriptionInput)
    setEditingDescription(false)
  }

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleTitleSave()
    else if (e.key === 'Escape') { setEditingTitle(false); setTitleInput(section.title) }
  }

  return (
    <div
      className={cn(
        'group',
        isDragging && 'opacity-50',
        isActive && 'ring-2 ring-indigo-500'
      )}
      draggable={true}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
    >
      <div
        className={cn(
          'flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors',
          isActive ? 'bg-indigo-50' : 'hover:bg-gray-50'
        )}
        onClick={onSelect}
      >
        <button
          onClick={(e) => { e.stopPropagation(); onToggleExpand() }}
          className="p-1 text-gray-400 hover:text-gray-600"
          aria-label={isExpanded ? 'Collapse section' : 'Expand section'}
        >
          {isExpanded ? <ChevronDownIcon className="h-4 w-4" /> : <ChevronRightIcon className="h-4 w-4" />}
        </button>

        <div className="flex-1 min-w-0" onClick={onSelect}>
          {editingTitle ? (
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              onBlur={handleTitleSave}
              onKeyDown={handleTitleKeyDown}
              className="w-full px-2 py-1 text-sm border border-indigo-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
              autoFocus
            />
          ) : (
            <h4 className="font-medium text-gray-900 truncate" onDoubleClick={() => { setEditingTitle(true); setTitleInput(section.title) }}>
              {section.title}
            </h4>
          )}
          {section.description && !editingDescription && (
            <p className="text-xs text-gray-500 truncate" onDoubleClick={() => { setEditingDescription(true); setDescriptionInput(section.description ?? '') }}>
              {section.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); onMoveUp() }}
            disabled={sectionIndex === 0}
            className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Move section up"
          >
            <ArrowUpIcon className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onMoveDown() }}
            className="p-1 text-gray-400 hover:text-gray-600"
            aria-label="Move section down"
          >
            <ArrowDownIcon className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setEditingTitle(true); setTitleInput(section.title) }}
            className="p-1 text-gray-400 hover:text-gray-600"
            aria-label="Edit section title"
          >
            <EditIcon className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete() }}
            className="p-1 text-gray-400 hover:text-red-600"
            aria-label="Delete section"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="w-8 text-center text-xs text-gray-400 font-mono">
          {sectionIndex + 1}
        </div>
      </div>

      {isExpanded && (
        <div className="ml-6 mt-2 space-y-2 border-l-2 border-gray-200 pl-3">
          {lessons.length === 0 ? (
            <div className="text-center py-3">
              <p className="text-xs text-gray-400 mb-2">No lessons in this section</p>
              <div className="flex gap-1 justify-center">
                <button
                  onClick={(e) => { e.stopPropagation(); onAddLesson('VIDEO') }}
                  className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                >
                  <VideoIcon className="h-3 w-3 mr-1" /> Video
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onAddLesson('TEXT') }}
                  className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                >
                  <FileTextIcon className="h-3 w-3 mr-1" /> Text
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onAddLesson('QUIZ') }}
                  className="px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded hover:bg-purple-200"
                >
                  <HelpCircleIcon className="h-3 w-3 mr-1" /> Quiz
                </button>
              </div>
            </div>
          ) : (
            lessons.map((lesson, lessonIndex) => (
              <LessonItem
                key={lesson.id}
                lesson={lesson}
                lessonIndex={lessonIndex}
                isActive={activeLessonId === lesson.id}
                isDragging={false}
                onSelect={() => onLessonSelect(lesson.id)}
                onUpdateTitle={(title) => onUpdateLesson(lesson.id, { title })}
                onDelete={() => onDeleteLesson(lesson.id)}
                onMoveUp={() => onMoveLessonUp(lesson.id)}
                onMoveDown={() => onMoveLessonDown(lesson.id)}
                onDragStart={(e) => onLessonDragStart(e, section.id, lesson.id)}
                onDragOver={onLessonDragOver}
                onDrop={(e) => onLessonDrop(e, lesson.id, section.id)}
                onDragEnd={onLessonDragEnd}
              />
            ))
          )}

          <div className="flex gap-1 pt-2">
            <button
              onClick={(e) => { e.stopPropagation(); onAddLesson('VIDEO') }}
              className="flex-1 px-2 py-1.5 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
            >
              <VideoIcon className="h-3 w-3 mr-1" /> Add Video
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onAddLesson('TEXT') }}
              className="flex-1 px-2 py-1.5 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
            >
              <FileTextIcon className="h-3 w-3 mr-1" /> Add Text
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onAddLesson('QUIZ') }}
              className="flex-1 px-2 py-1.5 text-xs bg-purple-100 text-purple-700 rounded hover:bg-purple-200"
            >
              <HelpCircleIcon className="h-3 w-3 mr-1" /> Add Quiz
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

interface LessonItemProps {
  lesson: Lesson
  lessonIndex: number
  isActive: boolean
  isDragging: boolean
  onSelect: () => void
  onUpdateTitle: (title: string) => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onDragStart: (e: React.DragEvent) => void
  onDragOver: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
  onDragEnd: () => void
}

function LessonItem({
  lesson,
  lessonIndex,
  isActive,
  isDragging,
  onSelect,
  onUpdateTitle,
  onDelete,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: LessonItemProps) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleInput, setTitleInput] = useState(lesson.title)

  const lessonType = lesson.type ?? 'TEXT'
  const Icon = LESSON_TYPE_ICONS[lessonType]
  const colorClass = LESSON_TYPE_COLORS[lessonType]

  const handleTitleSave = () => {
    onUpdateTitle(titleInput)
    setEditingTitle(false)
  }

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleTitleSave()
    else if (e.key === 'Escape') { setEditingTitle(false); setTitleInput(lesson.title) }
  }

  return (
    <div
      className={cn(
        'group relative',
        isDragging && 'opacity-50',
        isActive && 'bg-indigo-50'
      )}
      draggable={true}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
    >
      <div
        className={cn(
          'flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors',
          isActive ? 'bg-indigo-50' : 'hover:bg-gray-50'
        )}
        onClick={onSelect}
      >
        <div className={cn('p-1 rounded', colorClass)}>
          <Icon className="h-3.5 w-3.5" />
        </div>

        <div className="flex-1 min-w-0">
          {editingTitle ? (
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              onBlur={handleTitleSave}
              onKeyDown={handleTitleKeyDown}
              className="w-full px-2 py-1 text-sm border border-indigo-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
              autoFocus
            />
          ) : (
            <p className="font-medium text-gray-900 truncate" onDoubleClick={() => { setEditingTitle(true); setTitleInput(lesson.title) }}>
              {lesson.title}
            </p>
          )}
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>{lesson.type}</span>
            {lesson.type === 'VIDEO' && lesson.duration != null && lesson.duration > 0 && (
              <span>{Math.floor(lesson.duration / 60)}:{String(lesson.duration % 60).padStart(2, '0')}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); onMoveUp() }}
            disabled={lessonIndex === 0}
            className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Move lesson up"
          >
            <ArrowUpIcon className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onMoveDown() }}
            className="p-1 text-gray-400 hover:text-gray-600"
            aria-label="Move lesson down"
          >
            <ArrowDownIcon className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete() }}
            className="p-1 text-gray-400 hover:text-red-600"
            aria-label="Delete lesson"
          >
            <TrashIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="w-6 text-center text-xs text-gray-400 font-mono">
          {lessonIndex + 1}
        </div>
      </div>
    </div>
  )
}