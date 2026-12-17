'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardFooter } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'
import { MagnifyingGlassIcon, FilterIcon, BookOpenIcon, ClockIcon, UsersIcon } from '@/components/ui/icons'
import { CourseCardSkeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/utils/cn'

interface Course {
  id: string
  title: string
  slug: string
  description: string
  thumbnailUrl: string | null
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
  duration: number | null
  category: { id: string; name: string; slug: string } | null
  enrollmentCount: number
  createdAt: string
}

interface Category {
  id: string
  name: string
  slug: string
}

interface CoursesResponse {
  courses: Course[]
  total: number
  page: number
  limit: number
}

export function CourseCatalogContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const [courses, setCourses] = useState<Course[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit] = useState(12)
  
  const [filters, setFilters] = useState({
    categoryId: searchParams.get('categoryId') || '',
    level: searchParams.get('level') || '',
    search: searchParams.get('search') || '',
  })
  
  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch('/api/categories')
      if (res.ok) {
        const data = await res.json()
        setCategories(data.categories || [])
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error)
    }
  }, [])
  
  const fetchCourses = useCallback(async (pageNum: number = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: limit.toString(),
      })
      
      if (filters.categoryId) params.set('categoryId', filters.categoryId)
      if (filters.level) params.set('level', filters.level)
      if (filters.search) params.set('search', filters.search)
      
      const res = await fetch(`/api/courses?${params.toString()}`)
      if (res.ok) {
        const data: CoursesResponse = await res.json()
        setCourses(data.courses)
        setTotal(data.total)
        setPage(data.page)
      }
    } catch (error) {
      console.error('Failed to fetch courses:', error)
    } finally {
      setLoading(false)
    }
  }, [filters, limit])
  
  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])
  
  useEffect(() => {
    fetchCourses(page)
  }, [fetchCourses, page])
  
  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPage(1)
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    params.set('page', '1')
    router.push(`/courses?${params.toString()}`, { scroll: false })
  }
  
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleFilterChange('search', filters.search)
  }
  
  const totalPages = Math.ceil(total / limit)
  
  const levelColors = {
    BEGINNER: 'bg-green-100 text-green-800',
    INTERMEDIATE: 'bg-yellow-100 text-yellow-800',
    ADVANCED: 'bg-red-100 text-red-800',
  }
  
  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'Self-paced'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }
  
  if (loading && courses.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex gap-2">
            <CourseCardSkeleton />
            <CourseCardSkeleton />
            <CourseCardSkeleton />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => <CourseCardSkeleton key={i} />)}
        </div>
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <Input
            placeholder="Search courses..."
            value={filters.search}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            className="pl-10"
            aria-label="Search courses"
          />
        </form>
        
        <div className="flex flex-wrap gap-2">
          <Select
            label="Category"
            value={filters.categoryId}
            onChange={(e) => handleFilterChange('categoryId', e.target.value)}
            options={[
              { value: '', label: 'All Categories' },
              ...categories.map(c => ({ value: c.id, label: c.name })),
            ]}
            className="w-48"
          />
          
          <Select
            label="Level"
            value={filters.level}
            onChange={(e) => handleFilterChange('level', e.target.value)}
            options={[
              { value: '', label: 'All Levels' },
              { value: 'BEGINNER', label: 'Beginner' },
              { value: 'INTERMEDIATE', label: 'Intermediate' },
              { value: 'ADVANCED', label: 'Advanced' },
            ]}
            className="w-40"
          />
        </div>
      </div>
      
      {courses.length === 0 ? (
        <div className="text-center py-16">
          <BookOpenIcon className="mx-auto h-16 w-16 text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No courses found</h3>
          <p className="text-gray-500 mb-6">Try adjusting your filters or search terms</p>
          <Button variant="outline" onClick={() => {
            setFilters({ categoryId: '', level: '', search: '' })
            router.push('/courses', { scroll: false })
          }}>
            Clear Filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map(course => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
          
          {totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <span className="flex items-center px-4 text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function CourseCard({ course }: { course: Course }) {
  const levelColors = {
    BEGINNER: 'bg-green-100 text-green-800',
    INTERMEDIATE: 'bg-yellow-100 text-yellow-800',
    ADVANCED: 'bg-red-100 text-red-800',
  }
  
  return (
    <Card className="h-full flex flex-col overflow-hidden hover:shadow-md transition-shadow">
      {course.thumbnailUrl && (
        <div className="relative aspect-video overflow-hidden bg-gray-100">
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            loading="lazy"
          />
        </div>
      )}
      
      <CardContent className="flex-1 flex flex-col p-5">
        <div className="flex items-center gap-2 mb-2">
          {course.category && (
            <Badge variant="outline" className="text-xs">
              {course.category.name}
            </Badge>
          )}
          <Badge
            variant="outline"
            className={cn('text-xs', levelColors[course.level])}
          >
            {course.level.charAt(0) + course.level.slice(1).toLowerCase()}
          </Badge>
        </div>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
          {course.title}
        </h3>
        
        <p className="text-sm text-gray-600 flex-1 mb-4 line-clamp-3">
          {course.description}
        </p>
        
        <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
          {course.duration && (
            <span className="flex items-center gap-1">
              <ClockIcon className="h-4 w-4" />
              {formatDuration(course.duration)}
            </span>
          )}
          <span className="flex items-center gap-1">
            <UsersIcon className="h-4 w-4" />
            {course.enrollmentCount} students
          </span>
        </div>
      </CardContent>
      
      <CardFooter className="p-5 pt-0">
        <Button className="w-full" asChild>
          <a href={`/courses/${course.id}`}>View Course</a>
        </Button>
      </CardFooter>
    </Card>
  )
}

function formatDuration(seconds: number | null) {
  if (!seconds) return 'Self-paced'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}