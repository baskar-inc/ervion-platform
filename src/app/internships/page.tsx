import { Suspense } from 'react'
import { InternshipListingContent } from './InternshipListingContent'
import { InternshipCardSkeleton } from '@/components/ui/Skeleton'

export const metadata = {
  title: 'Internships - ERVION',
  description: 'Browse and apply for internship opportunities',
}

export default function InternshipsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">ERVION Internships</h1>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Browse Internships</h2>
          <Suspense fallback={<InternshipListingSkeleton />}>
            <InternshipListingContent />
          </Suspense>
        </div>
      </main>
    </div>
  )
}

function InternshipListingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-64 flex-shrink-0">
          <InternshipCardSkeleton />
          <InternshipCardSkeleton />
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