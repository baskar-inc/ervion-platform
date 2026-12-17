import { notFound, redirect } from 'next/navigation'
import { ApplicationWizard } from './ApplicationWizard'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/modules/auth/utils/requireAdmin'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params
  return {
    title: 'Apply for Internship - ERVION',
    description: 'Submit your application',
  }
}

export default async function ApplicationPage({ params }: PageProps) {
  const { id } = await params
  
  const { user, profile } = await getCurrentUser()
  
  if (!user) {
    redirect(`/login?redirect=/internships/${id}/apply`)
  }

  const internship = await prisma.internship.findUnique({
    where: { id },
  })

  if (!internship) {
    notFound()
  }

  if (!internship.isPublished) {
    notFound()
  }

  // Check deadline
  if (internship.deadline && new Date(internship.deadline) < new Date()) {
    notFound()
  }

  // Check if already applied
  const existingApplication = await prisma.internshipApplication.findUnique({
    where: { userId_internshipId: { userId: user.id, internshipId: internship.id } },
  })

  if (existingApplication) {
    redirect('/dashboard/applications')
  }

  // Get user profile for pre-filling
  const supabase = createServerSupabaseClient()
  const { data: profileData } = await supabase
    .from('profiles')
    .select('full_name, education, skills, avatar_url')
    .eq('id', user.id)
    .single()

  // Transform internship for ApplicationWizard (convert Date to string)
  const internshipForWizard = {
    ...internship,
    deadline: internship.deadline ? internship.deadline.toISOString() : '',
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
        <ApplicationWizard
          internship={internshipForWizard}
          userEmail={user.email || ''}
          userProfile={profileData}
        />
      </main>
    </div>
  )
}