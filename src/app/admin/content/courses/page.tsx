import { Suspense } from 'react'
import { getAdminCourses } from '../../actions'
import { AdminCoursesClient } from './AdminCoursesClient'
import { InternshipCardSkeleton } from '@/components/ui/Skeleton'

async function AdminCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string
    limit?: string
    status?: string
    categoryId?: string
    search?: string
  }>
}) {
  const params = await searchParams
  const page = parseInt(params.page || '1')
  const limit = parseInt(params.limit || '20')

  const result = await getAdminCourses(page, limit, {
    status: params.status as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | undefined,
    categoryId: params.categoryId,
    search: params.search,
  })

  return <AdminCoursesClient initialData={result} searchParams={params} />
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
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Lessons</th>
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

export default AdminCoursesPage