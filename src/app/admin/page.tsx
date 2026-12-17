import { Suspense } from 'react'
import { getDashboardMetrics } from './actions'
import { AdminDashboardClient } from './AdminDashboardClient'
import { DashboardSkeleton } from '@/components/ui/Skeleton'
import { UsersIcon, BookOpenIcon, BriefcaseIcon, FileTextIcon } from '@/components/ui/icons'

async function AdminDashboardServer() {
  const metrics = await getDashboardMetrics()

  return (
    <AdminDashboardClient initialMetrics={metrics} />
  )
}

function MetricCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
          <div className="flex items-center justify-between">
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-8 bg-gray-200 rounded w-full" />
            </div>
            <div className="h-12 w-12 bg-gray-200 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  )
}

function ChartsSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/3 mb-6" />
        <div className="h-64 bg-gray-200 rounded" />
      </div>
      <div className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/3 mb-6" />
        <div className="h-64 bg-gray-200 rounded" />
      </div>
    </div>
  )
}

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">ERVION Admin</h1>
            </div>
            <div className="flex items-center gap-4">
              <a href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900 font-medium">
                View Site
              </a>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
              <p className="text-gray-600 mt-1">Overview of your platform metrics and activity</p>
            </div>
          </div>

          {/* Metric Cards */}
          <Suspense fallback={<MetricCardsSkeleton />}>
            <AdminDashboardClient initialMetrics={null} />
          </Suspense>

          {/* Charts Section */}
          <div className="mt-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Analytics Overview</h3>
            <Suspense fallback={<ChartsSkeleton />}>
              <AdminDashboardClient initialMetrics={null} />
            </Suspense>
          </div>

          {/* Quick Actions */}
          <div className="mt-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <a
                href="/admin/content/courses/new"
                className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow flex items-center gap-4 group"
              >
                <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl group-hover:bg-indigo-200 transition-colors">
                  <BookOpenIcon className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Create Course</p>
                  <p className="text-sm text-gray-500">Add a new course to the catalog</p>
                </div>
              </a>
              <a
                href="/admin/internships"
                className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow flex items-center gap-4 group"
              >
                <div className="p-3 bg-green-100 text-green-600 rounded-xl group-hover:bg-green-200 transition-colors">
                  <BriefcaseIcon className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Create Internship</p>
                  <p className="text-sm text-gray-500">Post a new internship opportunity</p>
                </div>
              </a>
              <a
                href="/admin/users"
                className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow flex items-center gap-4 group"
              >
                <div className="p-3 bg-purple-100 text-purple-600 rounded-xl group-hover:bg-purple-200 transition-colors">
                  <UsersIcon className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Manage Users</p>
                  <p className="text-sm text-gray-500">View and manage student accounts</p>
                </div>
              </a>
              <a
                href="/admin/applications"
                className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow flex items-center gap-4 group"
              >
                <div className="p-3 bg-orange-100 text-orange-600 rounded-xl group-hover:bg-orange-200 transition-colors">
                  <FileTextIcon className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Review Applications</p>
                  <p className="text-sm text-gray-500">Process internship applications</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}