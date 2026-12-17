'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs'
import { Modal, ConfirmModal } from '@/components/ui/Modal'
import { BriefcaseIcon, MapPinIcon, CalendarIcon, DollarSignIcon, ClockIcon, Building2Icon, CheckCircleIcon, AlertCircleIcon, ArrowRightIcon, ExternalLinkIcon, UserIcon, BriefcaseIcon as BriefcaseIconSmall, InfoIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'
import { useToast } from '@/hooks/use-toast'
import { canStudentWithdraw } from '@/lib/validation/status-transitions'

interface Internship {
  id: string
  title: string
  companyName: string
  companyLogo: string | null
  location: string
  type: 'REMOTE' | 'ONSITE' | 'HYBRID'
  duration: string
  stipend: string | null
  description: string
  requirements: string[]
  applicationUrl: string | null
  deadline: string
  isPublished: boolean
  createdAt: string
  updatedAt: string
}

interface InternshipDetailContentProps {
  internship: Internship
  hasApplied: boolean
  applicationStatus: string | null
  applicationId: string | null
  isAdmin: boolean
  userId: string | null
}

const typeColors = {
  REMOTE: 'bg-blue-100 text-blue-800',
  ONSITE: 'bg-green-100 text-green-800',
  HYBRID: 'bg-purple-100 text-purple-800',
}

const typeIcons = {
  REMOTE: (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
      <path d="M12 9a3 3 0 100-6 3 3 0 000 6z" />
    </svg>
  ),
  ONSITE: (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
    </svg>
  ),
  HYBRID: (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
    </svg>
  ),
}

const statusColors = {
  SUBMITTED: 'bg-blue-100 text-blue-800',
  UNDER_REVIEW: 'bg-blue-100 text-blue-800',
  SHORTLISTED: 'bg-purple-100 text-purple-800',
  INTERVIEW_SCHEDULED: 'bg-indigo-100 text-indigo-800',
  OFFERED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  WITHDRAWN: 'bg-gray-100 text-gray-800',
}

const statusLabels = {
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under Review',
  SHORTLISTED: 'Shortlisted',
  INTERVIEW_SCHEDULED: 'Interview Scheduled',
  OFFERED: 'Offered',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
}

const isExpired = (deadline: string) => new Date(deadline) < new Date()

export function InternshipDetailContent({ 
  internship, 
  hasApplied, 
  applicationStatus, 
  applicationId,
  isAdmin,
  userId 
}: InternshipDetailContentProps) {
  const router = useRouter()
  const { addToast } = useToast()
  const [showApplyModal, setShowApplyModal] = useState(false)
  const [showWithdrawModal, setShowWithdrawModal] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)
  const expired = isExpired(internship.deadline)

  const handleApply = () => {
    if (!userId) {
      router.push(`/login?redirect=/internships/${internship.id}/apply`)
      return
    }
    if (hasApplied) {
      router.push('/dashboard/applications')
      return
    }
    if (expired) {
      addToast({
        type: 'error',
        title: 'Application Closed',
        message: 'The application deadline for this internship has passed.',
      })
      return
    }
    router.push(`/internships/${internship.id}/apply`)
  }

  const handleWithdraw = async () => {
    if (!applicationId) return
    setWithdrawing(true)
    try {
      const res = await fetch(`/api/applications/${applicationId}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        addToast({
          type: 'success',
          title: 'Application Withdrawn',
          message: 'Your application has been successfully withdrawn.',
        })
        router.refresh()
      } else {
        const data = await res.json()
        addToast({
          type: 'error',
          title: 'Failed to Withdraw',
          message: data.error?.message || 'Unable to withdraw application',
        })
      }
    } catch {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'An unexpected error occurred',
      })
    } finally {
      setWithdrawing(false)
      setShowWithdrawModal(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="relative rounded-2xl overflow-hidden bg-white shadow-sm border border-gray-200">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 opacity-5" />
        
        <div className="relative p-6 lg:p-8 lg:flex lg:items-center lg:justify-between">
          <div className="flex items-start gap-6 mb-6 lg:mb-0">
            {internship.companyLogo ? (
              <img
                src={internship.companyLogo}
                alt={`${internship.companyName} logo`}
                className="h-20 w-20 lg:h-24 lg:w-24 rounded-xl object-cover bg-gray-100"
              />
            ) : (
              <div className="h-20 w-20 lg:h-24 lg:w-24 rounded-xl bg-gray-100 flex items-center justify-center">
                <Building2Icon className="h-10 w-10 lg:h-12 lg:w-12 text-gray-400" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <Badge
                  variant="outline"
                  className={cn('text-sm', typeColors[internship.type])}
                >
                  {typeIcons[internship.type]}
                  {internship.type.charAt(0) + internship.type.slice(1).toLowerCase()}
                </Badge>
                {!internship.isPublished && !isAdmin && (
                  <Badge variant="secondary">Draft</Badge>
                )}
                {expired && (
                  <Badge variant="danger">Expired</Badge>
                )}
              </div>
              <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
                {internship.title}
              </h1>
              <p className="text-xl text-gray-600">{internship.companyName}</p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 lg:ml-8">
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
              <span className="flex items-center gap-1.5">
                <MapPinIcon className="h-4 w-4" />
                {internship.location}
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarIcon className="h-4 w-4" />
                {internship.duration}
              </span>
              {internship.stipend && (
                <span className="flex items-center gap-1.5 text-green-700 font-medium">
                  <DollarSignIcon className="h-4 w-4" />
                  {internship.stipend}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {hasApplied && applicationStatus && (
                <Button variant="outline" asChild>
                  <a href="/dashboard/applications">
                    View Application
                    <ArrowRightIcon className="h-4 w-4 ml-1" />
                  </a>
                </Button>
              )}
              {!hasApplied && userId && !expired && internship.isPublished && (
                <Button onClick={() => setShowApplyModal(true)} size="lg" className="w-full sm:w-auto">
                  Apply Now
                  <ArrowRightIcon className="h-4 w-4 ml-1" />
                </Button>
              )}
              {!hasApplied && !userId && !expired && internship.isPublished && (
                <Button variant="outline" onClick={() => router.push(`/login?redirect=/internships/${internship.id}/apply`)} size="lg" className="w-full sm:w-auto">
                  Sign in to Apply
                </Button>
              )}
              {(expired || !internship.isPublished) && !hasApplied && (
                <Button variant="outline" disabled size="lg" className="w-full sm:w-auto">
                  {expired ? 'Deadline Passed' : 'Not Accepting Applications'}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Deadline bar */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <ClockIcon className="h-4 w-4" />
              <span>Application Deadline: <strong className="text-gray-900">{formatDate(internship.deadline)}</strong></span>
              {expired && (
                <Badge variant="danger" className="text-xs">Expired</Badge>
              )}
            </div>
            {internship.applicationUrl && (
              <Button variant="ghost" size="sm" asChild>
                <a href={internship.applicationUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLinkIcon className="h-4 w-4 mr-1" />
                  External Application
                </a>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid lg:grid-cols-4 gap-6">
        {/* Left Column - Details */}
        <div className="lg:col-span-3 space-y-6">
          <Tabs defaultValue="description">
            <TabsList className="border-b border-gray-200">
              <TabsTrigger value="description">Description</TabsTrigger>
              <TabsTrigger value="requirements">Requirements</TabsTrigger>
              <TabsTrigger value="company">Company Info</TabsTrigger>
            </TabsList>
            
            <TabsContent value="description" className="mt-6">
              <div className="prose prose-gray max-w-none">
                <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
                  {internship.description}
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="requirements" className="mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Requirements & Skills</h3>
              <div className="flex flex-wrap gap-2">
                {internship.requirements.map((req, index) => (
                  <Badge key={index} variant="outline" className="text-sm px-3 py-1">
                    {req}
                  </Badge>
                ))}
              </div>
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">What we're looking for:</h4>
                <ul className="list-disc list-inside text-gray-700 space-y-1">
                  <li>Strong communication and collaboration skills</li>
                  <li>Ability to work independently and in a team</li>
                  <li>Eagerness to learn and grow</li>
                  <li>Relevant coursework or projects preferred</li>
                </ul>
              </div>
            </TabsContent>
            
            <TabsContent value="company" className="mt-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    {internship.companyLogo ? (
                      <img
                        src={internship.companyLogo}
                        alt={`${internship.companyName} logo`}
                        className="h-16 w-16 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-lg bg-gray-100 flex items-center justify-center">
                        <Building2Icon className="h-8 w-8 text-gray-400" />
                      </div>
                    )}
                    <div className="flex-1">
                      <h4 className="text-xl font-semibold text-gray-900">{internship.companyName}</h4>
                      <p className="text-gray-600 mt-1">{internship.location}</p>
                      <div className="flex items-center gap-2 mt-3">
                        <Badge variant="outline" className={cn(typeColors[internship.type])}>
                          {typeIcons[internship.type]}
                          {internship.type.charAt(0) + internship.type.slice(1).toLowerCase()}
                        </Badge>
                        <Badge variant="outline">{internship.duration}</Badge>
                      </div>
                    </div>
                  </div>
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h5 className="font-medium text-gray-900 mb-3">About this opportunity</h5>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-500">Duration</p>
                        <p className="font-medium text-gray-900">{internship.duration}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Type</p>
                        <p className="font-medium text-gray-900 capitalize">{internship.type.toLowerCase()}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Location</p>
                        <p className="font-medium text-gray-900">{internship.location}</p>
                      </div>
                      {internship.stipend && (
                        <div>
                          <p className="text-gray-500">Stipend</p>
                          <p className="font-medium text-gray-900 text-green-700">{internship.stipend}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column - Apply/Status Card */}
        <div className="lg:col-span-1">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle className="text-lg">Application Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {hasApplied && applicationStatus && (
                <div className="space-y-4">
                  <div className="text-center">
                    <Badge
                      variant="outline"
                      className={cn('text-lg px-4 py-2', statusColors[applicationStatus as keyof typeof statusColors])}
                    >
                      {statusLabels[applicationStatus as keyof typeof statusLabels]}
                    </Badge>
                  </div>
                  
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                      <CalendarIcon className="h-4 w-4" />
                      <span>Applied recently</span>
                    </div>
                    
                    <p className="text-gray-700">
                      Your application is being reviewed by the hiring team. 
                      You'll be notified of any updates via email and dashboard.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <Button variant="outline" className="w-full" asChild>
                      <a href="/dashboard/applications">
                        View Application Details
                        <ArrowRightIcon className="h-4 w-4 ml-1" />
                      </a>
                    </Button>
                    
                    {hasApplied && applicationStatus && (
                      <>
                        {canStudentWithdraw(applicationStatus as 'SUBMITTED' | 'UNDER_REVIEW' | 'SHORTLISTED' | 'INTERVIEW_SCHEDULED' | 'OFFERED' | 'REJECTED' | 'WITHDRAWN') && (
                          <Button 
                            variant="ghost" 
                            className="w-full text-red-600 hover:text-red-700" 
                            onClick={() => setShowWithdrawModal(true)}
                          >
                            Withdraw Application
                          </Button>
                        )}
                        {!canStudentWithdraw(applicationStatus as 'SUBMITTED' | 'UNDER_REVIEW' | 'SHORTLISTED' | 'INTERVIEW_SCHEDULED' | 'OFFERED' | 'REJECTED' | 'WITHDRAWN') && applicationStatus !== 'WITHDRAWN' && (
                          <Button 
                            variant="ghost" 
                            className="w-full text-gray-400 cursor-not-allowed" 
                            disabled
                            title="Withdrawal is only allowed for Submitted or Under Review applications"
                          >
                            <InfoIcon className="h-4 w-4 mr-1" />
                            Cannot Withdraw
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
              
              {!hasApplied && userId && !expired && internship.isPublished && (
                <div className="text-center space-y-4">
                  <BriefcaseIcon className="mx-auto h-12 w-12 text-gray-300" />
                  <h4 className="font-semibold text-gray-900">Ready to apply?</h4>
                  <p className="text-gray-600 text-sm">
                    Submit your application with cover letter and resume.
                  </p>
                  <Button className="w-full" size="lg" onClick={() => router.push(`/internships/${internship.id}/apply`)}>
                    Start Application
                    <ArrowRightIcon className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              )}

              {!hasApplied && (!userId || expired || !internship.isPublished) && (
                <div className="text-center space-y-4">
                  <AlertCircleIcon className="mx-auto h-12 w-12 text-gray-300" />
                  <h4 className="font-semibold text-gray-900">
                    {expired ? 'Applications Closed' : !internship.isPublished ? 'Not Accepting Applications' : 'Sign in to Apply'}
                  </h4>
                  <p className="text-gray-600 text-sm">
                    {expired 
                      ? 'The application deadline has passed.'
                      : !internship.isPublished
                      ? 'This internship is not currently accepting applications.'
                      : 'Create an account or sign in to apply for this internship.'
                    }
                  </p>
                  {!userId && !expired && internship.isPublished && (
                    <Button variant="outline" className="w-full" onClick={() => router.push(`/login?redirect=/internships/${internship.id}/apply`)}>
                      Sign In
                    </Button>
                  )}
                </div>
              )}

              {isAdmin && (
                <div className="pt-4 border-t border-gray-200 space-y-2">
                  <p className="text-xs text-gray-500">Admin Actions</p>
                  <Button variant="outline" size="sm" className="w-full" asChild>
                    <a href={`/admin/internships/${internship.id}`}>
                      Edit Internship
                    </a>
                  </Button>
                  <Button variant="outline" size="sm" className="w-full" asChild>
                    <a href={`/admin/applications?internshipId=${internship.id}`}>
                      Review Applications
                    </a>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Withdraw Confirmation Modal */}
      <ConfirmModal
        isOpen={showWithdrawModal}
        onClose={() => setShowWithdrawModal(false)}
        onConfirm={handleWithdraw}
        title="Withdraw Application"
        message="Are you sure you want to withdraw your application? This action cannot be undone."
        confirmText="Withdraw"
        cancelText="Cancel"
        variant="danger"
        loading={withdrawing}
      />
    </div>
  )
}