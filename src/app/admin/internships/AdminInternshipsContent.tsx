'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'
import { Modal, ConfirmModal } from '@/components/ui/Modal'
import { MagnifyingGlassIcon, FilterIcon, PlusIcon, EditIcon, TrashIcon, EyeIcon, CalendarIcon, MapPinIcon, BriefcaseIcon, ChevronLeftIcon, ChevronRightIcon, XIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'
import { useToast } from '@/hooks/use-toast'
import { InternshipFormModal } from './InternshipFormModal'
import { AdminInternship, InternshipsResponse, TYPE_OPTIONS, typeColors, typeIcons } from './admin-internships-types'

export function AdminInternshipsContent() {
  const router = useRouter()
  const { addToast } = useToast()
  const [internships, setInternships] = useState<AdminInternship[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [showFilters, setShowFilters] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingInternship, setEditingInternship] = useState<AdminInternship | null>(null)
  const [deletingInternship, setDeletingInternship] = useState<AdminInternship | null>(null)
  
  const [filters, setFilters] = useState({
    isPublished: '',
    search: '',
  })

  const fetchInternships = useCallback(async (pageNum: number = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: limit.toString(),
      })
      
      if (filters.isPublished) params.set('isPublished', filters.isPublished)
      if (filters.search) params.set('search', filters.search)
      
      const res = await fetch(`/api/admin/internships?${params.toString()}`)
      if (res.ok) {
        const data: InternshipsResponse = await res.json()
        setInternships(data.internships)
        setTotal(data.total)
        setPage(data.page)
      }
    } catch (error) {
      console.error('Failed to fetch internships:', error)
    } finally {
      setLoading(false)
    }
  }, [filters, limit])

  useEffect(() => {
    fetchInternships(page)
  }, [fetchInternships, page])

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const handleCreate = () => {
    setEditingInternship(null)
    setShowCreateModal(true)
  }

  const handleEdit = (internship: AdminInternship) => {
    setEditingInternship(internship)
    setShowCreateModal(true)
  }

  const handleDelete = (internship: AdminInternship) => {
    setDeletingInternship(internship)
  }

  const confirmDelete = async () => {
    if (!deletingInternship) return
    
    try {
      const res = await fetch(`/api/admin/internships/${deletingInternship.id}`, {
        method: 'DELETE',
      })
      
      if (res.ok) {
        addToast({
          type: 'success',
          title: 'Internship Deleted',
          message: 'The internship has been deleted successfully',
        })
        router.refresh()
      } else {
        const data = await res.json()
        addToast({
          type: 'error',
          title: 'Delete Failed',
          message: data.error?.message || 'Unable to delete internship',
        })
      }
    } catch {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'An unexpected error occurred',
      })
    } finally {
      setDeletingInternship(null)
    }
  }

  const handleSave = async () => {
    // The modal handles the actual save
    router.refresh()
    setShowCreateModal(false)
    setEditingInternship(null)
  }

  const totalPages = Math.ceil(total / limit)

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'No deadline'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  if (loading && internships.length === 0) {
    return <AdminInternshipsSkeleton />
  }

  return (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative w-full sm:w-80">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Search internships..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10"
              aria-label="Search internships"
            />
          </div>
          
          <Select
            label="Status"
            value={filters.isPublished}
            onChange={(e) => handleFilterChange('isPublished', e.target.value)}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'true', label: 'Published' },
              { value: 'false', label: 'Draft' },
            ]}
            className="w-48"
          />
        </div>
        
        <Button onClick={handleCreate}>
          <PlusIcon className="h-4 w-4 mr-1" />
          Create Internship
        </Button>
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Deadline</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applications</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {internships.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <BriefcaseIcon className="h-12 w-12 text-gray-300" />
                      <p className="text-gray-500">No internships found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                internships.map(internship => (
                  <tr key={internship.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900 truncate max-w-xs">{internship.title}</p>
                        <p className="text-sm text-gray-500 truncate max-w-xs">{internship.companyName}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {internship.companyLogo ? (
                        <img src={internship.companyLogo} alt="" className="h-6 w-6 rounded-full object-cover" />
                      ) : (
                        <span className="text-sm text-gray-500">No logo</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="outline" className={cn(typeColors[internship.type])}>
                        <span className="flex items-center gap-1">
                          {internship.type === 'REMOTE' && <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" /><path d="M12 9a3 3 0 100-6 3 3 0 000 6z" /></svg>}
                          {internship.type === 'ONSITE' && <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>}
                          {internship.type === 'HYBRID' && <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" /><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>}
                        </span>
                        {internship.type.charAt(0) + internship.type.slice(1).toLowerCase()}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <MapPinIcon className="h-3.5 w-3.5" />
                        {internship.location}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <CalendarIcon className="h-3.5 w-3.5" />
                        {formatDate(internship.deadline)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={internship.isPublished ? 'success' : 'secondary'}>
                        {internship.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{internship.applicationCount}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(internship)}>
                          <EditIcon className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(internship)}>
                          <TrashIcon className="h-4 w-4" />
                        </Button>
                      </div>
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

      {/* Create/Edit Modal */}
      <InternshipFormModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false)
          setEditingInternship(null)
        }}
        internship={editingInternship}
        onSave={handleSave}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!deletingInternship}
        onClose={() => setDeletingInternship(null)}
        onConfirm={confirmDelete}
        title="Delete Internship"
        message={deletingInternship 
          ? `Are you sure you want to delete "${deletingInternship.title}"? This action cannot be undone.`
          : 'Are you sure you want to delete this internship? This action cannot be undone.'
        }
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  )
}

function AdminInternshipsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex gap-2">
          <div className="h-10 w-80 bg-gray-200 animate-pulse rounded" />
        </div>
        <div className="h-10 w-40 bg-gray-200 animate-pulse rounded" />
      </div>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Deadline</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applications</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                <td className="px-6 py-4"><div className="h-4 bg-gray-200 animate-pulse rounded w-3/4" /></td>
                <td className="px-6 py-4"><div className="h-4 bg-gray-200 animate-pulse rounded w-1/2" /></td>
                <td className="px-6 py-4"><div className="h-6 w-20 bg-gray-200 animate-pulse rounded" /></td>
                <td className="px-6 py-4"><div className="h-4 bg-gray-200 animate-pulse rounded w-1/2" /></td>
                <td className="px-6 py-4"><div className="h-4 bg-gray-200 animate-pulse rounded w-1/3" /></td>
                <td className="px-6 py-4"><div className="h-6 w-20 bg-gray-200 animate-pulse rounded" /></td>
                <td className="px-6 py-4"><div className="h-4 bg-gray-200 animate-pulse rounded w-1/4" /></td>
                <td className="px-6 py-4 text-right"><div className="h-8 w-24 bg-gray-200 animate-pulse rounded" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}