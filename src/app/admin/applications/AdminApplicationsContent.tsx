'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Modal, ConfirmModal } from '@/components/ui/Modal'
import { MagnifyingGlassIcon, FilterIcon, EyeIcon, ChevronLeftIcon, ChevronRightIcon, CheckIcon, DownloadIcon, UserIcon, BriefcaseIcon, CalendarIcon, MailIcon, FileTextIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'
import { useToast } from '@/hooks/use-toast'
import { validateTransition, getValidNextStatuses, ApplicationStatus, canStudentWithdraw } from '@/lib/validation/status-transitions'

interface Application {
  id: string
  internshipId: string
  userId: string
  status: ApplicationStatus
  coverLetter: string | null
  resumeUrl: string | null
  customAnswers: Record<string, string> | null
  submittedAt: string
  reviewedAt: string | null
  reviewedBy: string | null
  internship: {
    id: string
    title: string
    companyName: string
  }
  user: {
    id: string
    email: string
    profile: {
      fullName: string | null
      avatarUrl: string | null
      education: string | null
      skills: string[] | null
    }
  }
}

interface ApplicationsResponse {
  applications: Application[]
  total: number
  page: number
  limit: number
}

const STATUS_OPTIONS = [
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'SHORTLISTED', label: 'Shortlisted' },
  { value: 'INTERVIEW_SCHEDULED', label: 'Interview Scheduled' },
  { value: 'OFFERED', label: 'Offered' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'WITHDRAWN', label: 'Withdrawn' },
] as const

const statusColors = {
  SUBMITTED: 'bg-blue-100 text-blue-800',
  UNDER_REVIEW: 'bg-blue-100 text-blue-800',
  SHORTLISTED: 'bg-purple-100 text-purple-800',
  INTERVIEW_SCHEDULED: 'bg-indigo-100 text-indigo-800',
  OFFERED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  WITHDRAWN: 'bg-gray-100 text-gray-800',
}

export function AdminApplicationsContent() {
  const router = useRouter()
  const { addToast } = useToast()
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [selectedApplications, setSelectedApplications] = useState<string[]>([])
  const [viewingApplication, setViewingApplication] = useState<Application | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null)
  const [bulkUpdating, setBulkUpdating] = useState(false)
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [bulkStatus, setBulkStatus] = useState<ApplicationStatus>('UNDER_REVIEW')
  const [bulkFeedback, setBulkFeedback] = useState('')
  
  const [filters, setFilters] = useState({
    status: '',
    internshipId: '',
    search: '',
    dateFrom: '',
    dateTo: '',
  })

  const fetchApplications = useCallback(async (pageNum: number = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: limit.toString(),
      })
      
      if (filters.status) params.set('status', filters.status)
      if (filters.internshipId) params.set('internshipId', filters.internshipId)
      
      const res = await fetch(`/api/admin/applications?${params.toString()}`)
      if (res.ok) {
        const data: ApplicationsResponse = await res.json()
        setApplications(data.applications)
        setTotal(data.total)
        setPage(data.page)
        setSelectedApplications([])
      }
    } catch (error) {
      console.error('Failed to fetch applications:', error)
    } finally {
      setLoading(false)
    }
  }, [filters, limit])

  useEffect(() => {
    fetchApplications(page)
  }, [fetchApplications, page])

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const toggleSelect = (id: string) => {
    setSelectedApplications(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  const toggleSelectAll = () => {
    if (selectedApplications.length === applications.length) {
      setSelectedApplications([])
    } else {
      setApplications(apps => {
        setSelectedApplications(apps.map(a => a.id))
        return apps
      })
    }
  }

  const handleView = (application: Application) => {
    setViewingApplication(application)
  }

  const handleStatusChange = async (applicationId: string, newStatus: ApplicationStatus, feedback: string = '') => {
    setUpdatingStatus(applicationId)
    try {
      const res = await fetch(`/api/admin/applications/${applicationId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, feedback }),
      })

      if (res.ok) {
        addToast({
          type: 'success',
          title: 'Status Updated',
          message: `Application status changed to ${newStatus.replace('_', ' ')}`,
        })
        router.refresh()
      } else {
        const data = await res.json()
        addToast({
          type: 'error',
          title: 'Update Failed',
          message: data.error?.message || 'Unable to update status',
        })
      }
    } catch {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'An unexpected error occurred',
      })
    } finally {
      setUpdatingStatus(null)
    }
  }

  const handleBulkUpdate = async () => {
    if (selectedApplications.length === 0) return
    
    setBulkUpdating(true)
    try {
      const res = await fetch('/api/admin/applications/bulk-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationIds: selectedApplications,
          status: bulkStatus,
          feedback: bulkFeedback || undefined,
        }),
      })

      if (res.ok) {
        addToast({
          type: 'success',
          title: 'Bulk Update Complete',
          message: `${selectedApplications.length} applications updated to ${bulkStatus.replace('_', ' ')}`,
        })
        setShowBulkModal(false)
        setSelectedApplications([])
        router.refresh()
      } else {
        const data = await res.json()
        addToast({
          type: 'error',
          title: 'Bulk Update Failed',
          message: data.error?.message || 'Unable to update applications',
        })
      }
    } catch {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'An unexpected error occurred',
      })
    } finally {
      setBulkUpdating(false)
    }
  }

  const getValidTransitions = (currentStatus: ApplicationStatus): ApplicationStatus[] => {
    return getValidNextStatuses(currentStatus, true)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (loading && applications.length === 0) {
    return <AdminApplicationsSkeleton />
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative w-full lg:w-80">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Search student name/email..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10"
            />
          </div>
          
          <Select
            label="Status"
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            options={[
              { value: '', label: 'All Statuses' },
              ...STATUS_OPTIONS,
            ]}
            className="w-48"
          />
          
          <Input
            label="Date From"
            type="date"
            value={filters.dateFrom}
            onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
            className="w-40"
          />
          
          <Input
            label="Date To"
            type="date"
            value={filters.dateTo}
            onChange={(e) => handleFilterChange('dateTo', e.target.value)}
            className="w-40"
          />
          
          {selectedApplications.length > 0 && (
            <Button variant="outline" onClick={() => setShowBulkModal(true)}>
              Bulk Update ({selectedApplications.length})
            </Button>
          )}
        </div>
      </Card>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-3 w-12">
                  <input
                    type="checkbox"
                    checked={selectedApplications.length === applications.length && applications.length > 0}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                    aria-label="Select all"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Internship</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applied</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <BriefcaseIcon className="h-12 w-12 text-gray-300" />
                      <p className="text-gray-500">No applications found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                applications.map(application => (
                  <tr key={application.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => handleView(application)}>
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedApplications.includes(application.id)}
                        onChange={(e) => {
                          e.stopPropagation()
                          toggleSelect(application.id)
                        }}
                        className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {application.user.profile?.avatarUrl ? (
                          <img src={application.user.profile.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center">
                            <UserIcon className="h-4 w-4 text-gray-400" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-900">{application.user.profile?.fullName || 'Unknown'}</p>
                          <p className="text-sm text-gray-500">{application.user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{application.internship.title}</p>
                      <p className="text-sm text-gray-500">{application.internship.companyName}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {formatDateTime(application.submittedAt)}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="outline" className={cn(statusColors[application.status])}>
                        {application.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Select
                          value={application.status}
                          onChange={(e) => {
                            e.stopPropagation()
                            const newStatus = e.target.value as ApplicationStatus
                            const validTransitions = getValidTransitions(application.status)
                            if (validTransitions.includes(newStatus)) {
                              handleStatusChange(application.id, newStatus)
                            } else {
                              addToast({
                                type: 'error',
                                title: 'Invalid Transition',
                                message: `Cannot change from ${application.status.replace('_', ' ')} to ${newStatus.replace('_', ' ')}`,
                              })
                            }
                          }}
                          options={[
                            { value: application.status, label: application.status.replace('_', ' ') },
                            ...getValidTransitions(application.status).map(s => ({ value: s, label: s.replace('_', ' ') })),
                          ]}
                          disabled={updatingStatus === application.id}
                          className="w-40"
                        />
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleView(application) }}>
                          <EyeIcon className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {total > 0 && (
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
                Page {page} of {Math.ceil(total / limit)}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.min(Math.ceil(total / limit), p + 1))}
                disabled={page === Math.ceil(total / limit)}
              >
                Next
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Detail Modal */}
      <ApplicationDetailModal
        application={viewingApplication}
        isOpen={!!viewingApplication}
        onClose={() => setViewingApplication(null)}
        onStatusChange={handleStatusChange}
      />

      {/* Bulk Update Modal */}
      <Modal
        isOpen={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        title="Bulk Update Status"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            Update status for {selectedApplications.length} selected application(s).
          </p>
          
          <Select
            label="New Status"
            value={bulkStatus}
            onChange={(e) => setBulkStatus(e.target.value as ApplicationStatus)}
            options={STATUS_OPTIONS.map(s => ({ value: s.value, label: s.label }))}
          />
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Feedback (optional)
            </label>
            <Textarea
              placeholder="Feedback to send to all selected applicants..."
              value={bulkFeedback}
              onChange={(e) => setBulkFeedback(e.target.value)}
              rows={3}
            />
          </div>
          
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button variant="outline" onClick={() => setShowBulkModal(false)} disabled={bulkUpdating}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleBulkUpdate} loading={bulkUpdating}>
              Update {selectedApplications.length} Applications
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function ApplicationDetailModal({
  application,
  isOpen,
  onClose,
  onStatusChange,
}: {
  application: Application | null
  isOpen: boolean
  onClose: () => void
  onStatusChange: (id: string, status: ApplicationStatus, feedback: string) => void
}) {
  const [feedback, setFeedback] = useState('')
  const [updating, setUpdating] = useState(false)
  const { addToast } = useToast()

  if (!application || !isOpen) return null

  const validTransitions = getValidNextStatuses(application.status, true)

  const handleStatusUpdate = async (newStatus: ApplicationStatus) => {
    setUpdating(true)
    try {
      await onStatusChange(application.id, newStatus, feedback)
      onClose()
    } catch {
      // Error handled in onStatusChange
    } finally {
      setUpdating(false)
    }
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Application: ${application.internship.title}`}
      size="xl"
      showCloseButton={true}
    >
      <div className="space-y-6 max-h-[70vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{application.internship.title}</h3>
            <p className="text-gray-600">{application.internship.companyName}</p>
          </div>
          <Badge variant="outline" className={cn(statusColors[application.status])}>
            {application.status.replace('_', ' ')}
          </Badge>
        </div>

        {/* Student Info */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Student Information</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                {application.user.profile?.avatarUrl ? (
                  <img src={application.user.profile.avatarUrl} alt="" className="h-12 w-12 rounded-full object-cover" />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center">
                    <UserIcon className="h-6 w-6 text-gray-400" />
                  </div>
                )}
                <div>
                  <p className="font-medium text-gray-900">{application.user.profile?.fullName || 'Unknown'}</p>
                  <p className="text-sm text-gray-500">{application.user.email}</p>
                </div>
              </div>
              
              {application.user.profile?.education && (
                <div>
                  <p className="text-sm text-gray-500">Education</p>
                  <p className="text-gray-900">{application.user.profile.education}</p>
                </div>
              )}
              
              {application.user.profile?.skills && application.user.profile.skills.length > 0 && (
                <div>
                  <p className="text-sm text-gray-500">Skills</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {application.user.profile.skills.map((skill, i) => (
                      <Badge key={i} variant="outline" className="text-xs">{skill}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Application Details</h4>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-500">Applied</p>
                <p className="text-gray-900">{formatDate(application.submittedAt)}</p>
              </div>
              
              {application.reviewedAt && (
                <div>
                  <p className="text-sm text-gray-500">Last Updated</p>
                  <p className="text-gray-900">{formatDate(application.reviewedAt)}</p>
                </div>
              )}
              
              {application.resumeUrl && (
                <div>
                  <p className="text-sm text-gray-500">Resume</p>
                  <a href={application.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
                    <FileTextIcon className="h-4 w-4" />
                    View Resume
                    <DownloadIcon className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Cover Letter */}
        {application.coverLetter && (
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">Cover Letter</h4>
            <div className="bg-gray-50 p-4 rounded-lg whitespace-pre-wrap text-gray-700">
              {application.coverLetter}
            </div>
          </div>
        )}

        {/* Custom Answers */}
        {application.customAnswers && Object.keys(application.customAnswers).length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">Additional Questions</h4>
            <div className="space-y-3">
              {Object.entries(application.customAnswers).map(([question, answer]) => (
                <div key={question} className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-700 mb-1">{question}</p>
                  <p className="text-gray-900 whitespace-pre-wrap">{answer}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Status Update */}
        <div className="pt-4 border-t border-gray-200 space-y-4">
          <h4 className="font-medium text-gray-900">Update Status</h4>
          
          <div className="flex flex-wrap gap-2">
            {validTransitions.map(status => (
              <Button
                key={status}
                variant={status === 'REJECTED' ? 'danger' : status === 'OFFERED' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => handleStatusUpdate(status)}
                disabled={updating}
              >
                {status.replace('_', ' ')}
              </Button>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Feedback (optional, visible to student)
            </label>
            <Textarea
              placeholder="Add feedback for the applicant..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={3}
            />
          </div>
        </div>
      </div>
    </Modal>
  )
}

function AdminApplicationsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-4 mb-6">
        <div className="flex gap-2">
          <div className="h-10 w-80 bg-gray-200 animate-pulse rounded" />
          <div className="h-10 w-48 bg-gray-200 animate-pulse rounded" />
          <div className="h-10 w-48 bg-gray-200 animate-pulse rounded" />
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Internship</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applied</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                <td className="px-6 py-4"><div className="h-4 bg-gray-200 animate-pulse rounded w-1/2" /></td>
                <td className="px-6 py-4"><div className="h-4 bg-gray-200 animate-pulse rounded w-3/4" /></td>
                <td className="px-6 py-4"><div className="h-4 bg-gray-200 animate-pulse rounded w-1/2" /></td>
                <td className="px-6 py-4"><div className="h-6 w-24 bg-gray-200 animate-pulse rounded" /></td>
                <td className="px-6 py-4 text-right"><div className="h-8 w-32 bg-gray-200 animate-pulse rounded" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}