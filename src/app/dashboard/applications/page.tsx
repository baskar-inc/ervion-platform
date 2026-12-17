import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export default async function DashboardApplicationsPage() {
  const supabase = createServerSupabaseClient()
  
  const { data: { user }, error } = await supabase.auth.getUser()
  
  if (error || !user) {
    redirect('/login')
  }

  const applications = await prisma.internshipApplication.findMany({
    where: { userId: user.id },
    include: {
      internship: {
        select: {
          id: true,
          title: true,
          companyName: true,
          companyLogo: true,
          location: true,
          type: true,
          deadline: true,
        },
      },
    },
    orderBy: { submittedAt: 'desc' },
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <span className="text-xl font-bold text-gray-900">ERVION</span>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Applications</h1>
          <p className="text-gray-600 mt-1">Track and manage your internship applications</p>
        </div>

        {applications.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-6">You haven't applied to any internships yet.</p>
            <a href="/internships" className="text-indigo-600 hover:text-indigo-800 font-medium">
              Browse Internships
            </a>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {applications.map(app => (
              <div key={app.id} className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900">{app.internship.title}</h3>
                <p className="text-gray-600 text-sm">{app.internship.companyName}</p>
                <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
                  <span>{app.internship.location}</span>
                  <span className="px-2 py-1 text-xs bg-gray-100 rounded">{app.internship.type}</span>
                </div>
                <div className="mt-4 text-sm text-gray-500">
                  Applied {new Date(app.submittedAt).toLocaleDateString()}
                </div>
                <div className="mt-4">
                  <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                    {app.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}