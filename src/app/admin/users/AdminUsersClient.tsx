'use client'

import { useState, useCallback } from 'react'
import { cn } from '@/lib/utils/cn'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Table, TableHeader, TableBody, TableRow, TableCell, TableHead } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { Skeleton } from '@/components/ui/Skeleton'
import {
  SearchIcon,
  FilterIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  EditIcon,
  TrashIcon,
  EyeIcon,
  UserIcon,
  ShieldIcon,
  DownloadIcon,
  RefreshCwIcon,
} from '@/components/ui/icons'
import { Dropdown, DropdownItem } from '@/components/ui/Dropdown'
import { format } from 'date-fns'

interface User {
  id: string
  name: string
  email: string
  avatar: string | null
  role: 'STUDENT' | 'ADMIN'
  status: 'ACTIVE' | 'SUSPENDED'
  enrollmentsCount: number
  applicationsCount: number
  certificatesCount: number
  createdAt: string
  lastLoginAt: string | null
}

interface UsersData {
  users: User[]
  total: number
  page: number
  limit: number
  totalPages: number
}

interface AdminUsersClientProps {
  initialData: UsersData
  searchParams: {
    page?: string
    limit?: string
    role?: string
    status?: string
    search?: string
    dateFrom?: string
    dateTo?: string
  }
}

export function AdminUsersClient({ initialData, searchParams }: AdminUsersClientProps) {
  const [data, setData] = useState<UsersData>(initialData)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState(searchParams.search || '')
  const [roleFilter, setRoleFilter] = useState(searchParams.role || '')
  const [statusFilter, setStatusFilter] = useState(searchParams.status || '')
  const [dateFrom, setDateFrom] = useState(searchParams.dateFrom || '')
  const [dateTo, setDateTo] = useState(searchParams.dateTo || '')
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({
    key: 'createdAt',
    direction: 'desc',
  })
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [showFilters, setShowFilters] = useState(false)

  const fetchUsers = useCallback(async (page = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...(search && { search }),
        ...(roleFilter && { role: roleFilter }),
        ...(statusFilter && { status: statusFilter }),
        ...(dateFrom && { dateFrom }),
        ...(dateTo && { dateTo }),
        sort: sortConfig.key,
        order: sortConfig.direction,
      })

      const response = await fetch(`/admin/users?${params}`)
      if (!response.ok) throw new Error('Failed to fetch users')
      const result = await response.json()
      setData(result)
    } catch (error) {
      console.error('Failed to fetch users:', error)
    } finally {
      setLoading(false)
    }
  }, [search, roleFilter, statusFilter, dateFrom, dateTo, sortConfig])

  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }))
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    fetchUsers(1)
  }

  const handleFilterChange = () => {
    fetchUsers(1)
  }

  const handleSelectionChange = (userId: string, selected: boolean) => {
    setSelectedUsers((prev) =>
      selected ? [...prev, userId] : prev.filter((id) => id !== userId)
    )
  }

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedUsers(data.users.map((u) => u.id))
    } else {
      setSelectedUsers([])
    }
  }

  const handleBulkAction = async (action: 'activate' | 'suspend' | 'delete') => {
    if (selectedUsers.length === 0) return

    try {
      const response = await fetch('/admin/users/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, userIds: selectedUsers }),
      })
      if (!response.ok) throw new Error('Bulk action failed')
      fetchUsers(data.page)
      setSelectedUsers([])
    } catch (error) {
      console.error('Bulk action failed:', error)
    }
  }

  const roleBadges: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' }> = {
    STUDENT: { label: 'Student', variant: 'default' },
    ADMIN: { label: 'Admin', variant: 'success' },
  }

  const statusBadges: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' }> = {
    ACTIVE: { label: 'Active', variant: 'success' },
    SUSPENDED: { label: 'Suspended', variant: 'danger' },
  }

  const columns = [
    { key: 'avatar', label: 'User', sortable: false },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'role', label: 'Role', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'enrollmentsCount', label: 'Enrollments', sortable: true },
    { key: 'applicationsCount', label: 'Applications', sortable: true },
    { key: 'certificatesCount', label: 'Certificates', sortable: true },
    { key: 'createdAt', label: 'Joined', sortable: true },
    { key: 'actions', label: 'Actions', sortable: false },
  ]

  return (
    <div className="space-y-6">
      {/* Header with Search and Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1 max-w-md">
          <form onSubmit={handleSearch} className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              type="search"
              placeholder="Search users by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </form>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="gap-2"
          >
            <FilterIcon className="h-4 w-4" />
            <span>Filters</span>
            <ChevronDownIcon className={cn('h-4 w-4 transition-transform', showFilters && 'rotate-180')} />
          </Button>

          <Dropdown
            trigger={
              <Button variant="outline" className="gap-2">
                <DownloadIcon className="h-4 w-4" />
                <span>Export</span>
                <ChevronDownIcon className="h-4 w-4" />
              </Button>
            }
            content={
              <>
                <DropdownItem onClick={() => console.log('Export CSV')}>
                  <DownloadIcon className="h-4 w-4 mr-2" />
                  Download CSV
                </DropdownItem>
                <DropdownItem onClick={() => console.log('Export PDF')}>
                  <DownloadIcon className="h-4 w-4 mr-2" />
                  Download PDF
                </DropdownItem>
              </>
            }
            align="right"
          />

          <Button variant="secondary" onClick={() => fetchUsers(data.page)} className="gap-2">
            <RefreshCwIcon className="h-4 w-4" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Advanced Filters */}
      {showFilters && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4 animate-slide-down">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <Select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                placeholder="All Roles"
                options={[
                  { value: '', label: 'All Roles' },
                  { value: 'STUDENT', label: 'Student' },
                  { value: 'ADMIN', label: 'Admin' },
                ]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                placeholder="All Statuses"
                options={[
                  { value: '', label: 'All Statuses' },
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'SUSPENDED', label: 'Suspended' },
                ]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date From</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date To</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="flex items-end">
              <Button variant="secondary" onClick={handleFilterChange} className="w-full">
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-6">
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map((col) => (
                    <TableHead key={col.key} className="w-[100px]">
                      <Skeleton variant="text" width="80%" />
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    {columns.map((col) => (
                      <TableCell key={col.key}>
                        <Skeleton variant="text" width="60%" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : data.users.length === 0 ? (
          <div className="p-12 text-center">
            <UserIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">No users found</h3>
            <p className="text-gray-500">Try adjusting your search or filters</p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <input
                      type="checkbox"
                      checked={selectedUsers.length === data.users.length && data.users.length > 0}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </TableHead>
                  {columns.map((col) => (
                    <TableHead
                      key={col.key}
                      className={cn(
                        col.sortable && 'cursor-pointer select-none hover:bg-gray-50',
                        col.key === 'avatar' && 'w-40',
                        col.key === 'actions' && 'w-48 text-right'
                      )}
                      onClick={col.sortable ? () => handleSort(col.key) : undefined}
                    >
                      <div className="flex items-center gap-1">
                        <span>{col.label}</span>
                        {col.sortable && sortConfig.key === col.key && (
                          sortConfig.direction === 'asc' ? (
                            <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                          ) : (
                            <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                          )
                        )}
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="w-12">
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(user.id)}
                        onChange={(e) => handleSelectionChange(user.id, e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className={cn('h-8 w-8 rounded-full flex items-center justify-center text-sm font-medium', user.avatar ? '' : 'bg-indigo-100 text-indigo-600')}>
                          {user.avatar ? (
                            <img src={user.avatar} alt={user.name} className="h-8 w-8 rounded-full" />
                          ) : (
                            <UserIcon className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{user.name}</p>
                          <p className="text-sm text-gray-500">@{user.email.split('@')[0]}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={roleBadges[user.role].variant}>
                        {roleBadges[user.role].label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusBadges[user.status].variant}>
                        {statusBadges[user.status].label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center font-medium text-gray-900">
                      {user.enrollmentsCount}
                    </TableCell>
                    <TableCell className="text-center font-medium text-gray-900">
                      {user.applicationsCount}
                    </TableCell>
                    <TableCell className="text-center font-medium text-gray-900">
                      {user.certificatesCount}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {format(new Date(user.createdAt), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="text-right">
                      <Dropdown
                        trigger={
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <ChevronDownIcon className="h-4 w-4" />
                          </Button>
                        }
                        content={
                          <>
                            <DropdownItem onClick={() => console.log('View user', user.id)}>
                              <EyeIcon className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownItem>
                            <DropdownItem onClick={() => console.log('Edit user', user.id)}>
                              <EditIcon className="h-4 w-4 mr-2" />
                              Edit User
                            </DropdownItem>
                            <DropdownItem
                              onClick={() => console.log('Toggle status', user.id)}
                              className="text-orange-600"
                            >
                              {user.status === 'ACTIVE' ? (
                                <>
                                  <ShieldIcon className="h-4 w-4 mr-2" />
                                  Suspend User
                                </>
                              ) : (
                                <>
                                  <ShieldIcon className="h-4 w-4 mr-2" />
                                  Activate User
                                </>
                              )}
                            </DropdownItem>
                            <DropdownItem
                              onClick={() => console.log('Delete user', user.id)}
                              className="text-red-600"
                            >
                              <TrashIcon className="h-4 w-4 mr-2" />
                              Delete User
                            </DropdownItem>
                          </>
                        }
                        align="right"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Bulk Actions Bar */}
            {selectedUsers.length > 0 && (
              <div className="bg-yellow-50 border-t border-yellow-200 px-6 py-3 flex items-center justify-between">
                <span className="text-sm font-medium text-yellow-800">
                  {selectedUsers.length} user{selectedUsers.length !== 1 ? 's' : ''} selected
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkAction('activate')}
                    disabled={selectedUsers.length === 0}
                  >
                    Activate
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkAction('suspend')}
                    disabled={selectedUsers.length === 0}
                  >
                    Suspend
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkAction('delete')}
                    disabled={selectedUsers.length === 0}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    Delete
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedUsers([])}
                  >
                    Clear
                  </Button>
                </div>
              </div>
            )}

            {/* Pagination */}
            <div className="px-6 py-4 border-t border-gray-200">
              <Pagination
                currentPage={data.page}
                totalPages={data.totalPages}
                onPageChange={fetchUsers}
                showPageSize
                pageSizeOptions={[10, 20, 50, 100]}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}