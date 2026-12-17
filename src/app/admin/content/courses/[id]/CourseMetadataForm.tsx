'use client'

import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { RichTextEditor } from '@/components/ui/RichTextEditor'
import { SaveIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'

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

interface CourseMetadataFormProps {
  course: CourseData
  onUpdate: (course: CourseData) => void
  isNew: boolean
}

export function CourseMetadataForm({
  course,
  onUpdate,
  isNew,
}: CourseMetadataFormProps) {
  const [title, setTitle] = useState(course.title)
  const [slug, setSlug] = useState(course.slug)
  const [description, setDescription] = useState(course.description)
  const [categoryId, setCategoryId] = useState(course.categoryId)
  const [level, setLevel] = useState(course.level)
  const [thumbnailUrl, setThumbnailUrl] = useState(course.thumbnailUrl)
  const [status, setStatus] = useState(course.status)

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .substring(0, 100)
  }

  const handleTitleChange = (value: string) => {
    setTitle(value)
    if (!slug || slug === generateSlug(title)) {
      setSlug(generateSlug(value))
    }
  }

  const handleUpdate = () => {
    onUpdate({
      ...course,
      title,
      slug,
      description,
      categoryId,
      level,
      thumbnailUrl,
      status,
    })
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="max-w-3xl space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Title *</label>
          <Input
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Enter course title"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Slug *</label>
          <Input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="course-slug"
            required
          />
          <p className="text-sm text-gray-500 mt-1">URL-friendly identifier. Auto-generated from title.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Description *</label>
          <RichTextEditor
            value={description}
            onChange={(_, html) => setDescription(html)}
            placeholder="Describe what students will learn..."
            maxChars={5000}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Category *</label>
            <Select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              options={[
                { value: '', label: 'Select category' },
              ]}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Level *</label>
            <Select
              value={level}
              onChange={(e) => setLevel(e.target.value as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED')}
              options={LEVEL_OPTIONS}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Thumbnail URL</label>
          <Input
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
            placeholder="https://example.com/thumbnail.jpg"
          />
          {thumbnailUrl && (
            <div className="mt-2">
              <img src={thumbnailUrl} alt="Thumbnail preview" className="h-32 w-auto rounded border border-gray-200" />
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Status</label>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED')}
            options={STATUS_OPTIONS}
          />
        </div>

        <div className="pt-4 border-t border-gray-200 flex justify-end gap-2">
          <Button variant="outline" onClick={handleUpdate}>
            <SaveIcon className="h-4 w-4 mr-1" />
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  )
}