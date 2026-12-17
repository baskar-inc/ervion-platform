import { Suspense } from 'react'
import { AdminInternshipsContent } from './AdminInternshipsContent'
import { Skeleton, InternshipCardSkeleton } from '@/components/ui/Skeleton'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'

export default async function AdminInternshipsPage() {
  await requireAdmin()

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">ERVION Admin</h1>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Manage Internships</h2>
          </div>
          <Suspense fallback={<AdminInternshipsSkeleton />}>
            <AdminInternshipsContent />
          </Suspense>
        </div>
      </main>
    </div>
  )
}

function AdminInternshipsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex gap-2">
          <Skeleton variant="rectangular" className="h-10 w-40" />
        </div>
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
                <td className="px-6 py-4"><Skeleton variant="text" width="60%" /></td>
                <td className="px-6 py-4"><Skeleton variant="text" width="80%" /></td>
                <td className="px-6 py-4"><Skeleton variant="rectangular" width="80" height="24" /></td>
                <td className="px-6 py-4"><Skeleton variant="text" width="80%" /></td>
                <td className="px-6 py-4"><Skeleton variant="text" width="60%" /></td>
                <td className="px-6 py-4"><Skeleton variant="rectangular" width="80" height="24" /></td>
                <td className="px-6 py-4"><Skeleton variant="text" width="30%" /></td>
                <td className="px-6 py-4 text-right"><Skeleton variant="rectangular" width="120" height="36" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}