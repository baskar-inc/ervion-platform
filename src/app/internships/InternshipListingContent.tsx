'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardFooter } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'
import { MagnifyingGlassIcon, FilterIcon, BriefcaseIcon, CalendarIcon, MapPinIcon, DollarSignIcon, ChevronLeftIcon, ChevronRightIcon, XIcon } from '@/components/ui/icons'
import { InternshipCardSkeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/utils/cn'

interface Internship {
  id: string
  title: string
  companyName: string
  companyLogo: string | null
  location: string
  type: 'REMOTE' | 'ONSITE' | 'HYBRID'
  duration: string
  stipend: string | null
  requirements: string[]
  deadline: string
  createdAt: string
  updatedAt: string
}

interface InternshipsResponse {
  internships: Internship[]
  total: number
  page: number
  limit: number
}

const TYPE_OPTIONS = [
  { value: 'REMOTE', label: 'Remote' },
  { value: 'ONSITE', label: 'On-site' },
  { value: 'HYBRID', label: 'Hybrid' },
] as const

const typeColors = {
  REMOTE: 'bg-blue-100 text-blue-800',
  ONSITE: 'bg-green-100 text-green-800',
  HYBRID: 'bg-purple-100 text-purple-800',
}

const typeIcons = {
  REMOTE: (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
      <path d="M12 9a3 3 0 100-6 3 3 0 000 6z" />
    </svg>
  ),
  ONSITE: (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
    </svg>
  ),
  HYBRID: (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
    </svg>
  ),
}

function isExpired(deadline: string) {
  return new Date(deadline) < new Date()
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function InternshipListingContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const [internships, setInternships] = useState<Internship[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit] = useState(12)
  const [showFilters, setShowFilters] = useState(false)
  
  const [filters, setFilters] = useState({
    location: searchParams.get('location') || '',
    type: searchParams.get('type') || '',
    skills: searchParams.get('skills') || '',
    search: searchParams.get('search') || '',
    activeOnly: searchParams.get('activeOnly') !== 'false',
  })

  const fetchInternships = useCallback(async (pageNum: number = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: limit.toString(),
      })
      
      if (filters.location) params.set('location', filters.location)
      if (filters.type) params.set('type', filters.type)
      if (filters.skills) params.set('skills', filters.skills)
      if (filters.search) params.set('search', filters.search)
      if (!filters.activeOnly) params.set('activeOnly', 'false')
      
      const res = await fetch(`/api/internships?${params.toString()}`)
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
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    params.set('page', '1')
    router.push(`/internships?${params.toString()}`, { scroll: false })
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleFilterChange('search', filters.search)
  }

  const hasActiveFilters = filters.location || filters.type || filters.skills || filters.search || !filters.activeOnly
  
  const clearFilters = () => {
    setFilters({ location: '', type: '', skills: '', search: '', activeOnly: true })
    router.push('/internships', { scroll: false })
  }

  const totalPages = Math.ceil(total / limit)

  if (loading && internships.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="lg:w-64 flex-shrink-0">
            <div className="sticky top-24 space-y-4">
              <InternshipFilterSidebarSkeleton />
            </div>
          </div>
          <div className="flex-1">
            <InternshipCardSkeleton />
            <InternshipCardSkeleton />
            <InternshipCardSkeleton />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header with filters toggle */}
      <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full lg:w-96">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <Input
            placeholder="Search internships..."
            value={filters.search}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            className="pl-10"
            aria-label="Search internships"
          />
        </form>
        
        <div className="flex flex-wrap gap-2 w-full lg:w-auto">
          <Button
            variant={showFilters ? 'primary' : 'outline'}
            onClick={() => setShowFilters(!showFilters)}
            className="lg:hidden"
          >
            <FilterIcon className="h-4 w-4 mr-1" />
            Filters
          </Button>
          
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <XIcon className="h-4 w-4 mr-1" />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Filters Sidebar */}
        <aside className={cn(
          'lg:w-64 flex-shrink-0',
          showFilters ? 'block' : 'lg:block'
        )}>
          <div className="sticky top-24">
            <InternshipFilterSidebar
              filters={filters}
              onFilterChange={handleFilterChange}
              activeOnly={filters.activeOnly}
              onActiveOnlyChange={(value) => handleFilterChange('activeOnly', value.toString())}
            />
          </div>
        </aside>

        {/* Results */}
        <div className="flex-1 min-w-0">
          {internships.length === 0 ? (
            <div className="text-center py-16">
              <BriefcaseIcon className="mx-auto h-16 w-16 text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No internships found</h3>
              <p className="text-gray-500 mb-6">Try adjusting your filters or search terms</p>
              {hasActiveFilters && (
                <Button variant="outline" onClick={clearFilters}>
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {internships.map(internship => (
                  <InternshipCard key={internship.id} internship={internship} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-8">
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
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function InternshipFilterSidebar({
  filters,
  onFilterChange,
  activeOnly,
  onActiveOnlyChange,
}: {
  filters: {
    location: string
    type: string
    skills: string
    search: string
    activeOnly: boolean
  }
  onFilterChange: (key: string, value: string) => void
  activeOnly: boolean
  onActiveOnlyChange: (value: boolean) => void
}) {
  return (
    <Card className="p-4">
      <h3 className="font-semibold text-gray-900 mb-4">Filters</h3>
      <div className="space-y-4">
        <div>
          <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1.5">
            Location
          </label>
          <Input
            id="location"
            placeholder="City, State, Country"
            value={filters.location}
            onChange={(e) => onFilterChange('location', e.target.value)}
            className="w-full"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Type
          </label>
          <div className="space-y-2">
            {TYPE_OPTIONS.map(option => (
              <label key={option.value} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.type.split(',').includes(option.value)}
                  onChange={(e) => {
                    const currentTypes = filters.type.split(',').filter(Boolean)
                    const newTypes = e.target.checked
                      ? [...currentTypes, option.value]
                      : currentTypes.filter(t => t !== option.value)
                    onFilterChange('type', newTypes.join(','))
                  }}
                  className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                />
                <span className="flex items-center gap-1.5 text-sm text-gray-700">
                  {typeIcons[option.value]}
                  {option.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="skills" className="block text-sm font-medium text-gray-700 mb-1.5">
            Skills (comma-separated)
          </label>
          <Input
            id="skills"
            placeholder="React, TypeScript, Node.js"
            value={filters.skills}
            onChange={(e) => onFilterChange('skills', e.target.value)}
            className="w-full"
          />
        </div>

        <div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={activeOnly}
              onChange={(e) => onActiveOnlyChange(e.target.checked)}
              className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
            />
            <span className="text-sm text-gray-700">Active deadlines only</span>
          </label>
        </div>
      </div>
    </Card>
  )
}

function InternshipFilterSidebarSkeleton() {
  return (
    <Card className="p-4">
      <div className="h-6 w-1/3 bg-gray-200 animate-pulse rounded mb-4" />
      <div className="space-y-4">
        <div className="h-10 bg-gray-200 animate-pulse rounded" />
        <div className="h-10 bg-gray-200 animate-pulse rounded" />
        <div className="h-10 bg-gray-200 animate-pulse rounded" />
        <div className="h-10 bg-gray-200 animate-pulse rounded" />
      </div>
    </Card>
  )
}

function InternshipCard({ internship }: { internship: Internship }) {
  const expired = isExpired(internship.deadline)
  
  return (
    <Card className="h-full flex flex-col overflow-hidden hover:shadow-md transition-shadow">
      <div className="relative aspect-video overflow-hidden bg-gray-100">
        {internship.companyLogo ? (
          <img
            src={internship.companyLogo}
            alt={`${internship.companyName} logo`}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-100">
            <BriefcaseIcon className="h-12 w-12 text-gray-300" />
          </div>
        )}
        <div className="absolute top-2 right-2">
          <Badge
            variant={expired ? 'danger' : 'success'}
            className="text-xs"
          >
            {expired ? 'Expired' : 'Open'}
          </Badge>
        </div>
        <div className="absolute top-2 left-2">
          <Badge
            variant="outline"
            className={cn('text-xs', typeColors[internship.type])}
          >
            {typeIcons[internship.type]}
            {internship.type.charAt(0) + internship.type.slice(1).toLowerCase()}
          </Badge>
        </div>
      </div>
      
      <CardContent className="flex-1 flex flex-col p-5">
        <div className="flex items-center gap-2 mb-2">
          {internship.companyLogo && (
            <img
              src={internship.companyLogo}
              alt=""
              className="h-6 w-6 rounded-full object-cover"
            />
          )}
          <span className="font-medium text-gray-900 text-sm truncate">{internship.companyName}</span>
        </div>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
          {internship.title}
        </h3>
        
        <div className="flex items-center gap-3 text-sm text-gray-500 mb-3 flex-wrap">
          <span className="flex items-center gap-1">
            <MapPinIcon className="h-3.5 w-3.5" />
            {internship.location}
          </span>
          <span className="flex items-center gap-1">
            <CalendarIcon className="h-3.5 w-3.5" />
            {internship.duration}
          </span>
        </div>
        
        {internship.stipend && (
          <div className="flex items-center gap-1 text-sm text-gray-600 mb-3">
            <DollarSignIcon className="h-4 w-4 text-green-600" />
            <span className="font-medium">{internship.stipend}</span>
          </div>
        )}
        
        <div className="flex flex-wrap gap-1 mt-auto">
          {internship.requirements.slice(0, 3).map((skill, index) => (
            <Badge key={index} variant="outline" className="text-xs">
              {skill}
            </Badge>
          ))}
          {internship.requirements.length > 3 && (
            <Badge variant="outline" className="text-xs text-gray-500">
              +{internship.requirements.length - 3} more
            </Badge>
          )}
        </div>
      </CardContent>
      
      <CardFooter className="p-5 pt-0 border-t border-gray-100">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">
            Apply by {formatDate(internship.deadline)}
          </span>
          <Button asChild size="sm" className="w-full sm:w-auto">
            <a href={`/internships/${internship.id}`}>View Details</a>
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}