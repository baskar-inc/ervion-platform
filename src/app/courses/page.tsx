import { Suspense } from 'react'
import { CourseCatalogContent } from './CourseCatalogContent'
import { CourseCardSkeleton } from '@/components/ui'

export const metadata = {
  title: 'Courses - ERVION',
  description: 'Browse and enroll in high-quality courses',
}

export default function CoursesPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">ERVION Courses</h1>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Browse Courses</h2>
          <Suspense fallback={<CourseCatalogSkeleton />}>
            <CourseCatalogContent />
          </Suspense>
        </div>
      </main>
    </div>
  )
}

function CourseCatalogSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex gap-2">
          <CourseCardSkeleton />
          <CourseCardSkeleton />
          <CourseCardSkeleton />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => <CourseCardSkeleton key={i} />)}
      </div>
      <div className="flex justify-center gap-2">
        <CourseCardSkeleton />
        <CourseCardSkeleton />
        <CourseCardSkeleton />
      </div>
    </div>
  )
}