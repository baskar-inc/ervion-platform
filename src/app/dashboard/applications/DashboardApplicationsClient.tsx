'use client'

import { DashboardApplicationsContent } from './DashboardApplicationsContent'

interface DashboardApplicationsClientProps {
  initialApplications: Array<{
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
  }>
  initialError: string | null
}

export function DashboardApplicationsClient({ initialApplications, initialError }: DashboardApplicationsClientProps) {
  return (
    <DashboardApplicationsContent 
      initialApplications={initialApplications}
    />
  )
}