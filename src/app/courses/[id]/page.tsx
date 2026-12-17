import { notFound } from 'next/navigation'
import { CourseDetailContent } from './CourseDetailContent'
import { CourseDetailSkeleton } from '@/components/ui/Skeleton'
import { Suspense } from 'react'

interface CourseDetailPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: CourseDetailPageProps) {
  const { id } = await params
  return {
    title: 'Course Details - ERVION',
    description: 'View course details and enroll',
  }
}

export default async function CourseDetailPage({ params }: CourseDetailPageProps) {
  const { id } = await params
  
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">ERVION</h1>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <Suspense fallback={<CourseDetailSkeleton />}>
          <CourseDetailContent courseId={id} />
        </Suspense>
      </main>
    </div>
  )
}