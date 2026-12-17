import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { InternshipDetailContent } from './InternshipDetailContent'
import { InternshipDetailSkeleton } from '@/components/ui/Skeleton'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/modules/auth/utils/requireAdmin'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params
  return {
    title: 'Internship Detail - ERVION',
    description: 'View internship details and apply',
  }
}

export default async function InternshipDetailPage({ params }: PageProps) {
  const { id } = await params
  
  const { user, profile } = await getCurrentUser()
  const isAdmin = profile?.role === 'ADMIN'

  const internship = await prisma.internship.findUnique({
    where: { id },
  })

  if (!internship) {
    notFound()
  }

  // Non-admins can only see published internships
  if (!internship.isPublished && !isAdmin) {
    notFound()
  }

  // Check if user has already applied
  let hasApplied = false
  let applicationStatus: string | null = null
  let applicationId: string | null = null
  if (user) {
    const existingApplication = await prisma.internshipApplication.findUnique({
      where: { userId_internshipId: { userId: user.id, internshipId: internship.id } },
      select: { id: true, status: true },
    })
    hasApplied = !!existingApplication
    applicationStatus = existingApplication?.status || null
    applicationId = existingApplication?.id || null
  }

  // Convert deadline to string for client component
  const internshipForClient = {
    ...internship,
    deadline: internship.deadline ? internship.deadline.toISOString() : '',
    createdAt: internship.createdAt.toISOString(),
    updatedAt: internship.updatedAt.toISOString(),
    type: internship.type as 'REMOTE' | 'ONSITE' | 'HYBRID',
  }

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
        <Suspense fallback={<InternshipDetailSkeleton />}>
          <InternshipDetailContent
            internship={internshipForClient}
            hasApplied={hasApplied}
            applicationStatus={applicationStatus}
            applicationId={applicationId}
            isAdmin={isAdmin}
            userId={user?.id || null}
          />
        </Suspense>
      </main>
    </div>
  )
}