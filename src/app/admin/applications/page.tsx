import { Suspense } from 'react'
import { AdminApplicationsContent } from './AdminApplicationsContent'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'

export default async function AdminApplicationsPage() {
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
            <h2 className="text-2xl font-bold text-gray-900">Review Applications</h2>
          </div>
          <Suspense fallback={<AdminApplicationsSkeleton />}>
            <AdminApplicationsContent />
          </Suspense>
        </div>
      </main>
    </div>
  )
}

function AdminApplicationsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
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