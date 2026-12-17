'use client'

import { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Checkbox } from '@/components/ui/Checkbox'
import { Label } from '@/components/ui/Label'
import { Alert } from '@/components/ui/Alert'
import { Skeleton } from '@/components/ui/Skeleton'
import Link from 'next/link'
import {
  BriefcaseIcon,
  EyeIcon,
  XIcon,
  CalendarIcon,
  MapPinIcon,
  Building2Icon,
  ArrowLeftIcon,
  FileTextIcon,
  FilterIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
  ClockIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  XCircleIcon,
  CheckIcon,
  SearchIcon,
  CalendarDaysIcon,
  InfoIcon,
} from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'
import { useToast } from '@/hooks/use-toast'
import { canStudentWithdraw, getStatusWorkflow, type ApplicationStatus } from '@/lib/validation/status-transitions'

interface InternshipApplication {
  id: string
  internshipId: string
  status: string
  coverLetter: string | null
  resumeUrl: string | null
  customAnswers: Record<string, string> | null
  submittedAt: string
  reviewedAt: string | null
  internship: {
    id: string
    title: string
    companyName: string
    companyLogo: string | null
    location: string
    type: string
    deadline: string | null
  }
}

interface DashboardApplicationsContentProps {
  initialApplications: InternshipApplication[]
  initialError?: string | null
}

const statusColors: Record<string, string> = {
  SUBMITTED: 'bg-blue-100 text-blue-800',
  UNDER_REVIEW: 'bg-yellow-100 text-yellow-800',
  SHORTLISTED: 'bg-purple-100 text-purple-800',
  INTERVIEW_SCHEDULED: 'bg-indigo-100 text-indigo-800',
  OFFERED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  WITHDRAWN: 'bg-gray-100 text-gray-800',
}

const typeColors: Record<string, string> = {
  REMOTE: 'bg-blue-100 text-blue-800',
  ONSITE: 'bg-green-100 text-green-800',
  HYBRID: 'bg-purple-100 text-purple-800',
}

const typeIcons = {
  REMOTE: (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
      <path d="M12 9a3 3 0 100-6 3 3 0 000 6z" />
    </svg>
  ),
  ONSITE: (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
    </svg>
  ),
  HYBRID: (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
    </svg>
  ),
}

const STATUS_WORKFLOW = getStatusWorkflow()

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatShortDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function getStatusLabel(status: string): string {
  return status.replace('_', ' ')
}

export function DashboardApplicationsContent({ initialApplications, initialError }: DashboardApplicationsContentProps) {
  const router = useRouter()
  const { addToast } = useToast()
  const [applications, setApplications] = useState<InternshipApplication[]>(initialApplications)
  const [loading, setLoading] = useState(false)
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(initialError || null)
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatuses, setSelectedStatuses] = useState<ApplicationStatus[]>([])
  const [dateRange, setDateRange] = useState<{ from: Date | null; to: Date | null }>({ from: null, to: null })
  const [showFilters, setShowFilters] = useState(false)
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card')
  
  // Refs for accessibility
  const filterButtonRef = useRef<HTMLButtonElement>(null)
  const firstFocusableRef = useRef<HTMLButtonElement>(null)
  const tableContainerRef = useRef<HTMLDivElement>(null)

  // Initialize from server data
  useEffect(() => {
    setApplications(initialApplications)
  }, [initialApplications])

  // Handle window resize for responsive view mode
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setViewMode('table')
      } else {
        setViewMode('card')
      }
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Filter applications
  const filteredApplications = useMemo(() => {
    return applications.filter(app => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const title = app.internship.title.toLowerCase()
        const company = app.internship.companyName.toLowerCase()
        if (!title.includes(query) && !company.includes(query)) {
          return false
        }
      }

      // Status filter
      if (selectedStatuses.length > 0 && !selectedStatuses.includes(app.status as ApplicationStatus)) {
        return false
      }

      // Date range filter
      const submittedDate = new Date(app.submittedAt)
      if (dateRange.from && submittedDate < dateRange.from) {
        return false
      }
      if (dateRange.to) {
        const toDate = new Date(dateRange.to)
        toDate.setHours(23, 59, 59, 999)
        if (submittedDate > toDate) {
          return false
        }
      }

      return true
    })
  }, [applications, searchQuery, selectedStatuses, dateRange])

  const handleWithdraw = useCallback(async (applicationId: string) => {
    setWithdrawingId(applicationId)
    try {
      const res = await fetch(`/api/applications/${applicationId}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        throw new Error('Failed to withdraw application')
      }
      addToast({ type: 'success', title: 'Application withdrawn' })
      setApplications(prev => prev.filter(app => app.id !== applicationId))
    } catch (err) {
      console.error('Failed to withdraw application:', err)
      addToast({ type: 'error', title: 'Failed to withdraw application' })
    } finally {
      setWithdrawingId(null)
    }
  }, [addToast])

  const handleStatusChange = useCallback((status: ApplicationStatus, checked: boolean) => {
    setSelectedStatuses(prev => 
      checked 
        ? [...prev, status]
        : prev.filter(s => s !== status)
    )
  }, [])

  const clearFilters = useCallback(() => {
    setSearchQuery('')
    setSelectedStatuses([])
    setDateRange({ from: null, to: null })
  }, [])

  const hasActiveFilters = searchQuery || selectedStatuses.length > 0 || dateRange.from || dateRange.to

  const canWithdraw = (status: string) => canStudentWithdraw(status as ApplicationStatus)

  const renderStatusTimeline = (currentStatus: string) => {
    const currentIndex = STATUS_WORKFLOW.indexOf(currentStatus as ApplicationStatus)
    if (currentIndex === -1) return null

    return (
      <div className="flex items-center gap-2 overflow-x-auto pb-2" role="img" aria-label={`Application status progress: ${getStatusLabel(currentStatus)}`}>
        {STATUS_WORKFLOW.map((status, index) => {
          const isCompleted = index < currentIndex
          const isCurrent = index === currentIndex
          const isFuture = index > currentIndex
          
          return (
            <span key={status} className="flex items-center flex-shrink-0">
              <div className="flex items-center">
                <span 
                  className={cn(
                    'w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium transition-all',
                    isCompleted ? 'bg-green-500 text-white' :
                    isCurrent ? 'bg-indigo-500 text-white ring-2 ring-indigo-500 ring-offset-2' :
                    'bg-gray-200 text-gray-400'
                  )}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  {isCompleted ? <CheckIcon className="h-3.5 w-3.5" /> : (index + 1)}
                </span>
              </div>
              <span className={cn(
                'ml-1.5 text-xs font-medium whitespace-nowrap hidden sm:block',
                isCurrent ? 'text-indigo-600' : 'text-gray-500'
              )}>
                {getStatusLabel(status)}
              </span>
              {index < STATUS_WORKFLOW.length - 1 && (
                <div className={cn(
                  'w-16 h-0.5 mx-1 hidden sm:block',
                  isCompleted ? 'bg-green-500' : 'bg-gray-200'
                )} aria-hidden="true" />
              )}
            </span>
          )
        })}
      </div>
    )
  }

  if (loading && applications.length === 0) {
    return <DashboardApplicationsSkeleton viewMode={viewMode} />
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50" role="alert">
        <nav className="bg-white shadow-sm border-b" aria-label="Main navigation">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex items-center">
                <Link href="/dashboard" className="flex items-center gap-2 text-gray-500 hover:text-gray-700">
                  <ArrowLeftIcon className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xl font-bold text-gray-900">ERVION</span>
                </Link>
              </div>
            </div>
          </div>
        </nav>
        <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <Alert variant="destructive" className="max-w-3xl mx-auto">
            <p className="font-medium">Failed to load applications</p>
            <p className="text-sm mt-1">{error}</p>
            <Button 
              variant="outline" 
              size="sm" 
              className="mt-3"
              onClick={() => window.location.reload()}
            >
              Try Again
            </Button>
          </Alert>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b" aria-label="Main navigation">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/dashboard" className="flex items-center gap-2 text-gray-500 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 rounded-md">
                <ArrowLeftIcon className="h-5 w-5" aria-hidden="true" />
                <span className="text-xl font-bold text-gray-900">ERVION</span>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Applications</h1>
          <p className="text-gray-600 mt-1">Track and manage your internship applications</p>
        </div>

        {/* Filters Section */}
        <Card className="mb-6">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              {/* Search */}
              <div className="relative flex-1">
                <label htmlFor="search-applications" className="sr-only">Search applications</label>
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" aria-hidden="true" />
                <Input
                  id="search-applications"
                  type="search"
                  placeholder="Search by internship title or company..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  aria-describedby="search-hint"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                    aria-label="Clear search"
                  >
                    <XCircleIcon className="h-5 w-5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Filter Button */}
              <button
                ref={filterButtonRef}
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-colors',
                  'bg-white border-gray-300 text-gray-700 hover:bg-gray-50',
                  hasActiveFilters && 'border-indigo-500 text-indigo-700 bg-indigo-50'
                )}
                aria-expanded={showFilters}
                aria-controls="filter-panel"
                aria-label={showFilters ? 'Hide filters' : 'Show filters'}
              >
                <FilterIcon className="h-4 w-4" aria-hidden="true" />
                Filters
                {hasActiveFilters && (
                  <span className="bg-indigo-100 text-indigo-700 text-xs font-medium px-1.5 py-0.5 rounded-full">
                    {selectedStatuses.length + (dateRange.from ? 1 : 0) + (dateRange.to ? 1 : 0)}
                  </span>
                )}
                <ChevronDownIcon className={cn('h-4 w-4 transition-transform', showFilters && 'rotate-180')} aria-hidden="true" />
              </button>

              {/* View Mode Toggle */}
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1" role="group" aria-label="View mode">
                <button
                  type="button"
                  onClick={() => setViewMode('card')}
                  className={cn(
                    'p-2 rounded-md transition-colors',
                    viewMode === 'card' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  )}
                  aria-pressed={viewMode === 'card'}
                  aria-label="Card view"
                >
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V8zm0 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2z" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={cn(
                    'p-2 rounded-md transition-colors',
                    viewMode === 'table' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  )}
                  aria-pressed={viewMode === 'table'}
                  aria-label="Table view"
                >
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V5zm0 2v2h4V7H3zm4 0v2h4V7H7zm4 0v2h4V7h-4zm0 4v2h4v-2h-4zm-4 0v2h4v-2H7zm-4 0v2h4v-2H3zm4 4v2h4v-2h-4zm4 0v2h4v-2h-4z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-red-600 hover:text-red-700"
                  aria-label="Clear all filters"
                >
                  <XCircleIcon className="h-4 w-4 mr-1" aria-hidden="true" />
                  Clear
                </Button>
              )}
            </div>

            {/* Expandable Filter Panel */}
            <div
              id="filter-panel"
              className={cn('mt-4 transition-all duration-200 overflow-hidden', showFilters ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0')}
              role="region"
              aria-label="Application filters"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                {/* Status Multi-select */}
                <fieldset>
                  <legend className="text-sm font-medium text-gray-900 mb-2">Status</legend>
                  <div className="flex flex-wrap gap-2">
                    {STATUS_WORKFLOW.map((status) => (
                      <label
                        key={status}
                        className={cn(
                          'inline-flex items-center gap-2 px-3 py-1.5 text-sm rounded-full border cursor-pointer transition-colors',
                          selectedStatuses.includes(status as ApplicationStatus)
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                            : 'bg-white border-gray-300 text-gray-700 hover:border-gray-400'
                        )}
                      >
                        <Checkbox
                          type="checkbox"
                          checked={selectedStatuses.includes(status as ApplicationStatus)}
                          onChange={(e) => handleStatusChange(status as ApplicationStatus, e.target.checked)}
                          className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                          aria-label={getStatusLabel(status)}
                        />
                        <span className="capitalize">{getStatusLabel(status).toLowerCase()}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {/* Date Range */}
                <fieldset>
                  <legend className="text-sm font-medium text-gray-900 mb-2">Applied Date</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="date-from" className="text-xs text-gray-500">From</Label>
                      <Input
                        id="date-from"
                        type="date"
                        value={dateRange.from ? dateRange.from.toISOString().split('T')[0] : ''}
                        onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value ? new Date(e.target.value) : null }))}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="date-to" className="text-xs text-gray-500">To</Label>
                      <Input
                        id="date-to"
                        type="date"
                        value={dateRange.to ? dateRange.to.toISOString().split('T')[0] : ''}
                        onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value ? new Date(e.target.value) : null }))}
                        className="mt-1"
                      />
                    </div>
                  </div>
                </fieldset>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results Count */}
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-gray-600" aria-live="polite">
            Showing <span className="font-medium">{filteredApplications.length}</span> of <span className="font-medium">{applications.length}</span> applications
          </p>
        </div>

        {/* Applications List */}
        {filteredApplications.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileTextIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" aria-hidden="true" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {applications.length === 0 ? 'No applications yet' : 'No matching applications'}
              </h3>
              <p className="text-gray-500 mb-6">
                {applications.length === 0 
                  ? 'You haven\'t applied to any internships yet.'
                  : 'Try adjusting your filters or search query.'}
              </p>
              {applications.length === 0 && (
                <Link href="/internships">
                  <Button>
                    <BriefcaseIcon className="h-4 w-4 mr-2" aria-hidden="true" />
                    Browse Internships
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Card View (Mobile) */}
            {viewMode === 'card' && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list" aria-label="Applications">
                {filteredApplications.map(application => (
                  <ApplicationCard
                    key={application.id}
                    application={application}
                    onWithdraw={handleWithdraw}
                    withdrawing={withdrawingId === application.id}
                    renderStatusTimeline={renderStatusTimeline}
                    canWithdraw={canWithdraw}
                  />
                ))}
              </div>
            )}

            {/* Table View (Desktop) */}
            {viewMode === 'table' && (
              <div ref={tableContainerRef} className="overflow-x-auto" role="region" aria-label="Applications table" tabIndex={0}>
                <table className="w-full" role="table">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Internship</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Company</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">Location</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">Type</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Applied</th>
                      <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredApplications.map(application => (
                      <ApplicationTableRow
                        key={application.id}
                        application={application}
                        onWithdraw={handleWithdraw}
                        withdrawing={withdrawingId === application.id}
                        canWithdraw={canWithdraw}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

// Application Card Component (Mobile/Card View)
function ApplicationCard({ 
  application, 
  onWithdraw, 
  withdrawing,
  renderStatusTimeline,
  canWithdraw
}: { 
  application: InternshipApplication
  onWithdraw: (id: string) => void
  withdrawing: boolean
  renderStatusTimeline: (status: string) => React.ReactNode
  canWithdraw: (status: string) => boolean
}) {
  const { internship, status, submittedAt } = application
  const canWithdrawApp = canWithdraw(status)

  return (
    <article className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden" role="listitem">
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-gray-900 truncate">{internship.title}</h4>
            <p className="text-gray-600 text-sm mt-0.5">{internship.companyName}</p>
          </div>
          <Badge className={cn('flex-shrink-0', statusColors[status] || 'bg-gray-100 text-gray-800')}>
            {getStatusLabel(status)}
          </Badge>
        </div>

        {/* Status Timeline */}
        <div className="mb-4" aria-label="Status progress">
          {renderStatusTimeline(status)}
        </div>

        <div className="space-y-2.5 mb-4 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <MapPinIcon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            <span>{internship.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            {typeIcons[internship.type as keyof typeof typeIcons]}
            <span className="capitalize">{internship.type.toLowerCase()}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            Applied {formatShortDate(submittedAt)}
          </div>
        </div>
        
        <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-100">
          <Link 
            href={`/internships/${internship.id}`}
            className="flex-1 min-w-[120px]"
          >
            <Button variant="outline" size="sm" className="w-full justify-center">
              <EyeIcon className="h-4 w-4 mr-1" aria-hidden="true" />
              View Details
            </Button>
          </Link>
          {canWithdrawApp && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => onWithdraw(application.id)}
              loading={withdrawing}
              className="text-red-600 hover:text-red-700 min-w-[100px]"
              aria-label={`Withdraw application for ${internship.title}`}
            >
              <XIcon className="h-4 w-4 mr-1" aria-hidden="true" />
              Withdraw
            </Button>
          )}
          {!canWithdrawApp && status !== 'WITHDRAWN' && (
            <Button 
              variant="ghost" 
              size="sm" 
              disabled
              className="text-gray-400 cursor-not-allowed min-w-[100px]"
              title="Withdrawal is only allowed for Submitted or Under Review applications"
              aria-label="Cannot withdraw - only allowed for Submitted or Under Review status"
            >
              <InfoIcon className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

// Application Table Row Component (Desktop/Table View)
function ApplicationTableRow({ 
  application, 
  onWithdraw, 
  withdrawing,
  canWithdraw
}: { 
  application: InternshipApplication
  onWithdraw: (id: string) => void
  withdrawing: boolean
  canWithdraw: (status: string) => boolean
}) {
  const { internship, status, submittedAt, reviewedAt } = application
  const canWithdrawApp = canWithdraw(status)

  return (
    <tr className="hover:bg-gray-50" role="row">
      <td className="px-4 py-4">
        <div>
          <Link href={`/internships/${internship.id}`} className="font-medium text-gray-900 hover:text-indigo-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded">
            {internship.title}
          </Link>
        </div>
      </td>
      <td className="px-4 py-4 hidden md:table-cell">
        <div className="text-gray-600">{internship.companyName}</div>
      </td>
      <td className="px-4 py-4 hidden lg:table-cell">
        <div className="flex items-center gap-1.5 text-gray-600">
          <MapPinIcon className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
          {internship.location}
        </div>
      </td>
      <td className="px-4 py-4 hidden lg:table-cell">
        <Badge variant="outline" className={cn('text-xs', typeColors[internship.type] || 'bg-gray-100 text-gray-800')}>
          {typeIcons[internship.type as keyof typeof typeIcons]}
          <span className="capitalize ml-1">{internship.type.toLowerCase()}</span>
        </Badge>
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-2">
          <Badge className={statusColors[status] || 'bg-gray-100 text-gray-800'}>
            {getStatusLabel(status)}
          </Badge>
          {reviewedAt && (
            <span className="text-xs text-gray-500">
              Reviewed {formatShortDate(reviewedAt)}
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-4 hidden md:table-cell">
        <div className="text-gray-600 whitespace-nowrap">Applied {formatShortDate(submittedAt)}</div>
      </td>
      <td className="px-4 py-4 text-right">
        <div className="flex items-center justify-end gap-2">
          <Link href={`/internships/${internship.id}`} className="text-indigo-600 hover:text-indigo-700 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded px-2 py-1">
            View
          </Link>
          {canWithdrawApp && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => onWithdraw(application.id)}
              loading={withdrawing}
              className="text-red-600 hover:text-red-700"
              aria-label={`Withdraw application for ${internship.title}`}
            >
              <XIcon className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
          {!canWithdrawApp && status !== 'WITHDRAWN' && (
            <Button 
              variant="ghost" 
              size="sm" 
              disabled
              className="text-gray-400 cursor-not-allowed"
              title="Withdrawal is only allowed for Submitted or Under Review applications"
              aria-label="Cannot withdraw - only allowed for Submitted or Under Review status"
            >
              <InfoIcon className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </td>
    </tr>
  )
}

// Skeleton Components
function DashboardApplicationsSkeleton({ viewMode }: { viewMode: 'card' | 'table' }) {
  if (viewMode === 'table') {
    return (
      <div className="overflow-x-auto" role="region" aria-label="Applications table" aria-busy="true">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th scope="col" className="px-4 py-3"><Skeleton variant="text" width="60%" /></th>
              <th scope="col" className="px-4 py-3 hidden md:table-cell"><Skeleton variant="text" width="50%" /></th>
              <th scope="col" className="px-4 py-3 hidden lg:table-cell"><Skeleton variant="text" width="40%" /></th>
              <th scope="col" className="px-4 py-3 hidden lg:table-cell"><Skeleton variant="text" width="30%" /></th>
              <th scope="col" className="px-4 py-3"><Skeleton variant="text" width="40%" /></th>
              <th scope="col" className="px-4 py-3 hidden md:table-cell"><Skeleton variant="text" width="40%" /></th>
              <th scope="col" className="px-4 py-3 text-right"><Skeleton variant="text" width="30%" /></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {[...Array(5)].map((_, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-4 py-4"><Skeleton variant="text" width="70%" /></td>
                <td className="px-4 py-4 hidden md:table-cell"><Skeleton variant="text" width="60%" /></td>
                <td className="px-4 py-4 hidden lg:table-cell"><Skeleton variant="text" width="50%" /></td>
                <td className="px-4 py-4 hidden lg:table-cell"><Skeleton variant="rectangular" width="80" height="24" /></td>
                <td className="px-4 py-4"><Skeleton variant="rectangular" width="100" height="24" /></td>
                <td className="px-4 py-4 hidden md:table-cell"><Skeleton variant="text" width="50%" /></td>
                <td className="px-4 py-4 text-right"><Skeleton variant="rectangular" width="80" height="36" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list" aria-label="Applications" aria-busy="true">
      {[...Array(6)].map((_, i) => (
        <ApplicationCardSkeleton key={i} />
      ))}
    </div>
  )
}

function ApplicationCardSkeleton() {
  return (
    <article className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden" role="listitem" aria-busy="true">
      <div className="p-4 sm:p-5 space-y-4 animate-pulse">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0 space-y-1">
            <Skeleton variant="text" width="70%" />
            <Skeleton variant="text" width="50%" />
          </div>
          <Skeleton variant="rectangular" width="100" height="24" />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {[...Array(4)].map((_, i) => (
            <span key={i} className="flex items-center flex-shrink-0">
              <Skeleton variant="circular" width="24" height="24" />
              <Skeleton variant="text" width="80" className="ml-1.5 hidden sm:block" />
              {i < 3 && <Skeleton variant="rectangular" width="64" height="4" className="mx-1 hidden sm:block" />}
            </span>
          ))}
        </div>
        <div className="space-y-2">
          <Skeleton variant="text" width="100%" />
          <Skeleton variant="text" width="60%" />
          <Skeleton variant="text" width="50%" />
        </div>
        <div className="flex gap-2 pt-3 border-t border-gray-100">
          <Skeleton variant="rectangular" className="h-10 flex-1 rounded" />
          <Skeleton variant="rectangular" className="h-10 w-20 rounded" />
        </div>
      </div>
    </article>
  )
}