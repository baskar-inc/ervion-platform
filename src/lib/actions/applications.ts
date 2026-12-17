'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { AppError } from '@/lib/errors'

export interface InternshipApplicationWithDetails {
  id: string
  internshipId: string
  status: string
  coverLetter: string | null
  resumeUrl: string | null
  customAnswers: Record<string, string> | null
  submittedAt: string
  reviewedAt: string | null
  internship: {
    id: string
    title: string
    companyName: string
    companyLogo: string | null
    location: string
    type: string
    deadline: string | null
  }
}

export async function getApplications(userId: string): Promise<InternshipApplicationWithDetails[]> {
  const supabase = createServerSupabaseClient()

  // Verify the user is authenticated and matches the requested userId
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  
  if (authError || !user || user.id !== userId) {
    throw new AppError('UNAUTHORIZED', 'Not authenticated', 401)
  }

  try {
    const applications = await prisma.internshipApplication.findMany({
      where: { userId },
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
          }
        }
      },
      orderBy: { submittedAt: 'desc' }
    })

    return applications.map(app => ({
      id: app.id,
      internshipId: app.internshipId,
      status: app.status,
      coverLetter: app.coverLetter,
      resumeUrl: app.resumeUrl,
      customAnswers: app.customAnswers as Record<string, string> | null,
      submittedAt: app.submittedAt.toISOString(),
      reviewedAt: app.reviewedAt?.toISOString() || null,
      internship: {
        id: app.internship.id,
        title: app.internship.title,
        companyName: app.internship.companyName,
        companyLogo: app.internship.companyLogo,
        location: app.internship.location,
        type: app.internship.type,
        deadline: app.internship.deadline?.toISOString() || null,
      }
    }))
  } catch (error) {
    console.error('Failed to fetch applications:', error)
    throw new AppError('FETCH_FAILED', 'Failed to load applications', 500)
  }
}