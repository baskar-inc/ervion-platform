import { Suspense } from 'react'
import { getUsers } from '../actions'
import { AdminUsersClient } from './AdminUsersClient'
import { DashboardSkeleton } from '@/components/ui/Skeleton'

async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string
    limit?: string
    role?: string
    status?: string
    search?: string
    dateFrom?: string
    dateTo?: string
  }>
}) {
  const params = await searchParams
  const page = parseInt(params.page || '1')
  const limit = parseInt(params.limit || '20')

  const result = await getUsers(page, limit, {
    role: params.role as 'STUDENT' | 'ADMIN' | undefined,
    status: params.status as 'ACTIVE' | 'SUSPENDED' | undefined,
    search: params.search,
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
  })

  // Transform API response to match AdminUsersClient expected format
  const transformedData = {
    ...result,
    users: result.users.map(u => ({
      id: u.id,
      name: u.fullName || u.email.split('@')[0],
      email: u.email,
      avatar: u.avatarUrl,
      role: u.role,
      status: u.status,
      enrollmentsCount: u._count?.enrollments || 0,
      applicationsCount: u._count?.applications || 0,
      certificatesCount: u._count?.certificates || 0,
      createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : String(u.createdAt),
      lastLoginAt: null,
    })),
  }

  return <AdminUsersClient initialData={transformedData} searchParams={params} />
}

function UsersTableSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden animate-pulse">
      <table className="w-full">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Avatar/Name</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Enrollments</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applications</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Certificates</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {[...Array(5)].map((_, i) => (
            <tr key={i}>
              <td className="px-6 py-4"><div className="flex items-center gap-3"><div className="h-8 w-8 bg-gray-200 rounded-full" /><div className="h-4 bg-gray-200 rounded w-32" /></div></td>
              <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-48" /></td>
              <td className="px-6 py-4"><div className="h-6 w-20 bg-gray-200 rounded" /></td>
              <td className="px-6 py-4"><div className="h-6 w-20 bg-gray-200 rounded" /></td>
              <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-16" /></td>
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

export default AdminUsersPage