'use client'

import { useState, useCallback, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'
import { Modal, ConfirmModal } from '@/components/ui/Modal'
import { Dropdown, DropdownItem, DropdownSeparator } from '@/components/ui/Dropdown'
import {
  MagnifyingGlassIcon,
  FilterIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  EditIcon,
  TrashIcon,
  EyeIcon,
  MoreVerticalIcon,
  DownloadIcon,
  XIcon,
  CheckIcon,
} from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'
import { useToast } from '@/hooks/use-toast'
import { AdminCourse, CoursesResponse } from '@/app/admin/actions'

interface AdminCoursesClientProps {
  initialData: CoursesResponse
  searchParams: {
    page?: string
    limit?: string
    status?: string
    categoryId?: string
    search?: string
  }
}

export function AdminCoursesClient({ initialData, searchParams }: AdminCoursesClientProps) {
  const router = useRouter()
  const searchParamsHook = useSearchParams()
  const { addToast } = useToast()
  
  const [courses, setCourses] = useState<AdminCourse[]>(initialData.courses)
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(initialData.total)
  const [page, setPage] = useState(initialData.page)
  const [limit] = useState(initialData.limit)
  const [selectedCourses, setSelectedCourses] = useState<string[]>([])
  const [deletingCourse, setDeletingCourse] = useState<AdminCourse | null>(null)
  const [bulkAction, setBulkAction] = useState<'publish' | 'unpublish' | 'archive' | 'delete' | 'export' | null>(null)
  const [showBulkModal, setShowBulkModal] = useState(false)
  
  const [filters, setFilters] = useState({
    status: searchParams.status || '',
    categoryId: searchParams.categoryId || '',
    search: searchParams.search || '',
  })

  const fetchCourses = useCallback(async (pageNum: number = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: limit.toString(),
      })
      
      if (filters.status) params.set('status', filters.status)
      if (filters.categoryId) params.set('categoryId', filters.categoryId)
      if (filters.search) params.set('search', filters.search)
      
      const res = await fetch(`/api/admin/content/courses?${params.toString()}`)
      if (res.ok) {
        const data: CoursesResponse = await res.json()
        setCourses(data.courses)
        setTotal(data.total)
        setPage(data.page)
        setSelectedCourses([])
      }
    } catch (error) {
      console.error('Failed to fetch courses:', error)
      addToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to load courses',
      })
    } finally {
      setLoading(false)
    }
  }, [filters, limit, addToast])

  useEffect(() => {
    fetchCourses(page)
  }, [fetchCourses, page])

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPage(1)
    // Update URL
    const newParams = new URLSearchParams(searchParamsHook.toString())
    if (value) newParams.set(key, value)
    else newParams.delete(key)
    newParams.set('page', '1')
    router.push(`/admin/content/courses?${newParams.toString()}`)
  }

  const toggleSelect = (id: string) => {
    setSelectedCourses(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  const toggleSelectAll = () => {
    if (selectedCourses.length === courses.length) {
      setSelectedCourses([])
    } else {
      setSelectedCourses(courses.map(c => c.id))
    }
  }

  const handleBulkAction = (action: 'publish' | 'unpublish' | 'archive' | 'delete' | 'export') => {
    if (selectedCourses.length === 0) return
    setBulkAction(action)
    setShowBulkModal(true)
  }

  const confirmBulkAction = async () => {
    if (!bulkAction || selectedCourses.length === 0) return

    try {
      let status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | null = null
      if (bulkAction === 'publish') status = 'PUBLISHED'
      else if (bulkAction === 'unpublish') status = 'DRAFT'
      else if (bulkAction === 'archive') status = 'ARCHIVED'

      if (status) {
        const res = await fetch('/api/admin/content/courses/bulk', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ courseIds: selectedCourses, status }),
        })
        if (res.ok) {
          addToast({
            type: 'success',
            title: 'Courses Updated',
            message: `${selectedCourses.length} courses ${bulkAction}d`,
          })
        } else {
          throw new Error('Failed to update courses')
        }
      } else if (bulkAction === 'delete') {
        await Promise.all(
          selectedCourses.map(id => fetch(`/api/admin/content/courses/${id}`, { method: 'DELETE' }))
        )
        addToast({
          type: 'success',
          title: 'Courses Deleted',
          message: `${selectedCourses.length} courses deleted`,
        })
      } else if (bulkAction === 'export') {
        const csv = generateCSV(courses.filter(c => selectedCourses.includes(c.id)))
        downloadCSV(csv, `courses-export-${new Date().toISOString().split('T')[0]}.csv`)
        addToast({
          type: 'success',
          title: 'Export Complete',
          message: 'CSV file downloaded',
        })
      }
      
      setShowBulkModal(false)
      setSelectedCourses([])
      router.refresh()
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Bulk Action Failed',
        message: 'An error occurred while processing the bulk action',
      })
    }
  }

  const confirmDelete = async () => {
    if (!deletingCourse) return
    
    try {
      const res = await fetch(`/api/admin/content/courses/${deletingCourse.id}`, { method: 'DELETE' })
      if (res.ok) {
        addToast({
          type: 'success',
          title: 'Course Deleted',
          message: 'The course has been deleted successfully',
        })
        router.refresh()
      } else {
        throw new Error('Delete failed')
      }
    } catch {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: 'Unable to delete course',
      })
    } finally {
      setDeletingCourse(null)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const getStatusBadge = (status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED') => {
    const variants = {
      DRAFT: 'secondary' as const,
      PUBLISHED: 'success' as const,
      ARCHIVED: 'warning' as const,
    }
    return <Badge variant={variants[status]}>{status}</Badge>
  }

  const totalPages = Math.ceil(total / limit)

  if (loading && courses.length === 0) {
    return <CoursesTableSkeleton />
  }

  return (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-2 flex-1">
          <div className="relative w-full sm:w-80">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Search courses..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10"
              aria-label="Search courses"
            />
          </div>
          
          <Select
            label="Status"
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'DRAFT', label: 'Draft' },
              { value: 'PUBLISHED', label: 'Published' },
              { value: 'ARCHIVED', label: 'Archived' },
            ]}
            className="w-40"
          />
          
          <Select
            label="Category"
            value={filters.categoryId}
            onChange={(e) => handleFilterChange('categoryId', e.target.value)}
            options={[
              { value: '', label: 'All Categories' },
              // Categories would be fetched from API in real implementation
            ]}
            className="w-48"
          />
        </div>
        
        <Link href="/admin/content/courses/new">
          <Button>
            <PlusIcon className="h-4 w-4 mr-2" />
            Create Course
          </Button>
        </Link>
      </div>

      {/* Bulk Actions Toolbar */}
      {selectedCourses.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="font-medium text-indigo-800">
              {selectedCourses.length} course{selectedCourses.length !== 1 ? 's' : ''} selected
            </span>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction('publish')}>
              <CheckIcon className="h-4 w-4 mr-1" />
              Publish
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction('unpublish')}>
              <XIcon className="h-4 w-4 mr-1" />
              Unpublish
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction('archive')}>
              Archive
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction('export')}>
              <DownloadIcon className="h-4 w-4 mr-1" />
              Export CSV
            </Button>
            <Button variant="danger" size="sm" onClick={() => handleBulkAction('delete')}>
              <TrashIcon className="h-4 w-4 mr-1" />
              Delete
            </Button>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setSelectedCourses([])}>
            <XIcon className="h-4 w-4 mr-1" />
            Clear Selection
          </Button>
        </div>
      )}

      {/* Courses Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-3 w-12">
                  <input
                    type="checkbox"
                    checked={selectedCourses.length === courses.length && courses.length > 0}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                    aria-label="Select all"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thumbnail</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sections</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Enrollments</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Updated</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {courses.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <svg className="h-12 w-12 text-gray-300" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 20a3 3 0 01-3-3H3a1 1 0 010-2h4a3 3 0 012.83-4H6.23a2.011 2.011 0 010-4H10a2.011 2.011 0 010 4h-3.77a3 3 0 012.83 4H10a3 3 0 013 3h4a1 1 0 010 2h-4a3 3 0 01-3 3z" clipRule="evenodd" />
                      </svg>
                      <p className="text-gray-500">No courses found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                courses.map(course => (
                  <tr key={course.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedCourses.includes(course.id)}
                        onChange={(e) => {
                          e.stopPropagation()
                          toggleSelect(course.id)
                        }}
                        className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      {course.thumbnailUrl ? (
                        <img src={course.thumbnailUrl} alt="" className="h-12 w-16 rounded object-cover" />
                      ) : (
                        <div className="h-12 w-16 rounded bg-gray-100 flex items-center justify-center">
                          <svg className="h-6 w-6 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 20a3 3 0 01-3-3H3a1 1 0 010-2h4a3 3 0 012.83-4H6.23a2.011 2.011 0 010-4H10a2.011 2.011 0 010 4h-3.77a3 3 0 012.83 4H10a3 3 0 013 3h4a1 1 0 010 2h-4a3 3 0 01-3 3z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900 truncate max-w-xs">{course.title}</p>
                        <p className="text-sm text-gray-500 truncate max-w-xs">{course.slug}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {course.category ? (
                        <span className="text-sm text-gray-600">{course.category.name}</span>
                      ) : (
                        <span className="text-sm text-gray-400">Uncategorized</span>
                      )}
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(course.status)}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{course._count.sections}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{course._count.enrollments}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{formatDate(course.updatedAt.toString())}</td>
                    <td className="px-6 py-4 text-right">
                      <Dropdown
                        trigger={
                          <Button variant="ghost" size="icon" aria-label="More actions">
                            <MoreVerticalIcon className="h-5 w-5" />
                          </Button>
                        }
                        content={
                          <>
                            <DropdownItem onClick={() => { router.push(`/admin/content/courses/${course.id}`) }}>
                              <EditIcon className="h-4 w-4 mr-2" />
                              Edit Course
                            </DropdownItem>
                            <DropdownItem onClick={() => { router.push(`/courses/${course.slug}`) }}>
                              <EyeIcon className="h-4 w-4 mr-2" />
                              View on Site
                            </DropdownItem>
                            <DropdownSeparator />
                            <DropdownItem
                              onClick={() => { setDeletingCourse(course) }}
                              destructive
                            >
                              <TrashIcon className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownItem>
                          </>
                        }
                        align="right"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <span className="text-sm text-gray-600">
              Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, total)} of {total} results
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeftIcon className="h-4 w-4" />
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
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!deletingCourse}
        onClose={() => setDeletingCourse(null)}
        onConfirm={confirmDelete}
        title="Delete Course"
        message={deletingCourse
          ? `Are you sure you want to delete "${deletingCourse.title}"? This action cannot be undone.`
          : 'Are you sure you want to delete this course? This action cannot be undone.'
        }
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />

      {/* Bulk Action Modal */}
      <Modal
        isOpen={showBulkModal}
        onClose={() => { setShowBulkModal(false); setBulkAction(null) }}
        title={bulkAction === 'publish' ? 'Publish Courses' : bulkAction === 'unpublish' ? 'Unpublish Courses' : bulkAction === 'archive' ? 'Archive Courses' : bulkAction === 'delete' ? 'Delete Courses' : 'Export Courses'}
        size="md"
      >
        {bulkAction === 'delete' && (
          <div className="space-y-4">
            <p className="text-gray-600">
              Are you sure you want to delete {selectedCourses.length} selected course(s)? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <Button variant="outline" onClick={() => { setShowBulkModal(false); setBulkAction(null) }}>
                Cancel
              </Button>
              <Button variant="danger" onClick={confirmBulkAction}>
                Delete {selectedCourses.length} Course{selectedCourses.length !== 1 ? 's' : ''}
              </Button>
            </div>
          </div>
        )}
        {(bulkAction === 'publish' || bulkAction === 'unpublish' || bulkAction === 'archive') && (
          <div className="space-y-4">
            <p className="text-gray-600">
              {bulkAction === 'publish' && 'Publish'} {bulkAction === 'unpublish' && 'Unpublish'} {bulkAction === 'archive' && 'Archive'} {selectedCourses.length} selected course(s).
            </p>
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <Button variant="outline" onClick={() => { setShowBulkModal(false); setBulkAction(null) }}>
                Cancel
              </Button>
              <Button variant="primary" onClick={confirmBulkAction}>
                {bulkAction === 'publish' && 'Publish'} {bulkAction === 'unpublish' && 'Unpublish'} {bulkAction === 'archive' && 'Archive'} {selectedCourses.length} Course{selectedCourses.length !== 1 ? 's' : ''}
              </Button>
            </div>
          </div>
        )}
        {bulkAction === 'export' && (
          <div className="space-y-4">
            <p className="text-gray-600">
              Export {selectedCourses.length} selected course(s) to CSV.
            </p>
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <Button variant="outline" onClick={() => { setShowBulkModal(false); setBulkAction(null) }}>
                Cancel
              </Button>
              <Button variant="primary" onClick={confirmBulkAction}>
                Export CSV
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function generateCSV(courses: AdminCourse[]): string {
  const headers = ['ID', 'Title', 'Slug', 'Category', 'Status', 'Sections', 'Enrollments', 'Updated', 'Created']
  const rows = courses.map(c => [
    c.id,
    c.title,
    c.slug,
    c.category?.name || 'Uncategorized',
    c.status,
    c._count.sections.toString(),
    c._count.enrollments.toString(),
    new Date(c.updatedAt).toISOString().split('T')[0],
    new Date(c.createdAt).toISOString().split('T')[0],
  ])
  return [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n')
}

function downloadCSV(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

function CoursesTableSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden animate-pulse">
      <table className="w-full">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thumbnail</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sections</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Enrollments</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Updated</th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {[...Array(5)].map((_, i) => (
            <tr key={i}>
              <td className="px-6 py-4"><div className="h-12 w-16 bg-gray-200 rounded" /></td>
              <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-48" /></td>
              <td className="px-6 py-4"><div className="h-6 w-24 bg-gray-200 rounded" /></td>
              <td className="px-6 py-4"><div className="h-6 w-24 bg-gray-200 rounded" /></td>
              <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-16" /></td>
              <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-16" /></td>
              <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-24" /></td>
              <td className="px-6 py-4 text-right"><div className="h-8 w-32 bg-gray-200 rounded" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}