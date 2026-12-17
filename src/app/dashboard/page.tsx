'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signOut } from '@/modules/auth/actions/signout'

// Mark as dynamic since it uses user-specific data and useToast
export const dynamic = 'force-dynamic'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/Progress'
import { DashboardSkeleton } from '@/components/ui/Skeleton'
import { Modal, ConfirmModal } from '@/components/ui/Modal'
import { 
  BookOpenIcon, 
  AwardIcon, 
  BriefcaseIcon, 
  ClockIcon, 
  ArrowRightIcon,
  ChevronRightIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
  EyeIcon,
  FileTextIcon,
  DownloadIcon,
  CalendarIcon,
  MapPinIcon,
  XIcon,
  AlertCircleIcon
} from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'
import { useToast } from '@/hooks/use-toast'

interface Enrollment {
  id: string
  courseId: string
  status: string
  progress: number
  enrolledAt: string
  completedAt: string | null
  course: {
    id: string
    title: string
    slug: string
    thumbnailUrl: string | null
    level: string
    duration: number | null
    category: { name: string } | null
  }
  lessonProgress: { lessonId: string; completed: boolean }[]
}

interface Certificate {
  id: string
  certificateNumber: string
  issuedAt: string
  course: {
    id: string
    title: string
    slug: string
    thumbnailUrl: string | null
  }
}

interface InternshipApplication {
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

interface Assessment {
  id: string
  title: string
  type: string
  passingScore: number
  timeLimit: number | null
  courseId: string
  courseTitle: string
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [profile, setProfile] = useState<{ full_name: string; role: string } | null>(null)
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [applications, setApplications] = useState<InternshipApplication[]>([])
  const [upcomingAssessments, setUpcomingAssessments] = useState<Assessment[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'courses' | 'certificates' | 'internships' | 'assessments'>('courses')
  
  const fetchData = async () => {
    try {
      const [userRes, enrollmentsRes, certificatesRes, applicationsRes] = await Promise.all([
        fetch('/api/auth/user'),
        fetch('/api/enrollments'),
        fetch('/api/certificates'),
        fetch('/api/internships/applications'),
      ])
      
      if (!userRes.ok) {
        router.push('/login')
        return
      }
      
      const userData = await userRes.json()
      setUser(userData.user)
      setProfile(userData.profile)
      
      if (enrollmentsRes.ok) {
        const data = await enrollmentsRes.json()
        setEnrollments(data.enrollments || [])
      }
      
      if (certificatesRes.ok) {
        const data = await certificatesRes.json()
        setCertificates(data.certificates || [])
      }
      
      if (applicationsRes.ok) {
        const data = await applicationsRes.json()
        setApplications(data.applications || [])
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const handleSignOut = async () => {
    await signOut()
    router.push('/')
    router.refresh()
  }
  
  if (loading) {
    return <DashboardSkeleton />
  }
  
  const activeEnrollments = enrollments.filter(e => e.status === 'ACTIVE')
  const completedEnrollments = enrollments.filter(e => e.status === 'COMPLETED')
  
  const getNextLesson = (enrollment: Enrollment) => {
    // This would need actual lesson data - simplified for now
    return null
  }
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }
  
  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'Self-paced'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">ERVION Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700 hidden sm:block">
                {profile?.full_name || user?.email}
              </span>
              <span className={cn(
                'px-2 py-1 text-xs font-medium rounded-full',
                profile?.role === 'ADMIN' ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800'
              )}>
                {profile?.role || 'STUDENT'}
              </span>
              <button
                onClick={handleSignOut}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              Welcome back, {profile?.full_name?.split(' ')[0] || 'Student'}!
            </h2>
          </div>
          
          {/* Stats Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">In Progress</p>
                    <p className="text-2xl font-bold text-gray-900">{activeEnrollments.length}</p>
                  </div>
                  <BookOpenIcon className="h-10 w-10 text-indigo-600" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Completed</p>
                    <p className="text-2xl font-bold text-gray-900">{completedEnrollments.length}</p>
                  </div>
                  <CheckCircleIcon className="h-10 w-10 text-green-600" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Certificates</p>
                    <p className="text-2xl font-bold text-gray-900">{certificates.length}</p>
                  </div>
                  <AwardIcon className="h-10 w-10 text-yellow-600" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Applications</p>
                    <p className="text-2xl font-bold text-gray-900">{applications.length}</p>
                  </div>
                  <BriefcaseIcon className="h-10 w-10 text-purple-600" />
                </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Tabs */}
          <div className="border-b border-gray-200 mb-6">
            <nav className="flex gap-4 -mb-px" aria-label="Dashboard sections">
              {[
                { id: 'courses', label: 'My Courses', count: enrollments.length, icon: BookOpenIcon },
                { id: 'certificates', label: 'Certificates', count: certificates.length, icon: AwardIcon },
                { id: 'internships', label: 'Applications', count: applications.length, icon: BriefcaseIcon },
                { id: 'assessments', label: 'Assessments', count: upcomingAssessments.length, icon: ClockIcon },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
                    'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2',
                    activeTab === tab.id
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  )}
                >
                  <tab.icon className="h-5 w-5" />
                  {tab.label}
                  {tab.count > 0 && (
                    <span className={cn(
                      'px-2 py-0.5 text-xs font-medium rounded-full',
                      activeTab === tab.id ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600'
                    )}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>
          
          {/* Tab Content */}
          {activeTab === 'courses' && (
            <CourseTab enrollments={enrollments} />
          )}
          
          {activeTab === 'certificates' && (
            <CertificatesTab certificates={certificates} />
          )}
          
          {activeTab === 'internships' && (
            <InternshipsTab applications={applications} />
          )}
          
          {activeTab === 'assessments' && (
            <AssessmentsTab assessments={upcomingAssessments} />
          )}
          
          {profile?.role === 'ADMIN' && (
            <div className="mt-8">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Admin Quick Links</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <a href="/admin" className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-purple-800 hover:bg-purple-100 transition-colors">
                  Admin Dashboard
                </a>
                <a href="/admin/courses" className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-purple-800 hover:bg-purple-100 transition-colors">
                  Manage Courses
                </a>
                <a href="/admin/students" className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-purple-800 hover:bg-purple-100 transition-colors">
                  Manage Students
                </a>
                <a href="/admin/internships" className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-purple-800 hover:bg-purple-100 transition-colors">
                  Manage Internships
                </a>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function CourseTab({ enrollments }: { enrollments: Enrollment[] }) {
  const activeEnrollments = enrollments.filter(e => e.status === 'ACTIVE')
  const completedEnrollments = enrollments.filter(e => e.status === 'COMPLETED')
  
  if (enrollments.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <BookOpenIcon className="mx-auto h-16 w-16 text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No courses yet</h3>
          <p className="text-gray-500 mb-6">Start your learning journey by browsing our course catalog</p>
          <Button asChild>
            <a href="/courses">Browse Courses</a>
          </Button>
        </CardContent>
      </Card>
    )
  }
  
  return (
    <div className="space-y-6">
      {activeEnrollments.length > 0 && (
        <section>
          <h3 className="text-lg font-medium text-gray-900 mb-4">In Progress</h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeEnrollments.map(enrollment => (
              <CourseCard key={enrollment.id} enrollment={enrollment} />
            ))}
          </div>
        </section>
      )}
      
      {completedEnrollments.length > 0 && (
        <section>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Completed</h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {completedEnrollments.map(enrollment => (
              <CourseCard key={enrollment.id} enrollment={enrollment} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function CourseCard({ enrollment }: { enrollment: Enrollment }) {
  const { course, progress, status } = enrollment
  
  return (
    <Card className="h-full">
      <div className="relative aspect-video overflow-hidden bg-gray-100">
        {course.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpenIcon className="h-12 w-12 text-gray-300" />
          </div>
        )}
        <div className="absolute top-2 right-2">
          <Badge className={status === 'COMPLETED' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}>
            {status === 'COMPLETED' ? 'Completed' : 'In Progress'}
          </Badge>
        </div>
      </div>
      <CardContent className="p-4">
        <h4 className="font-semibold text-gray-900 mb-1 line-clamp-2">{course.title}</h4>
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
          {course.category && <span>{course.category.name}</span>}
          <Badge variant="outline" className="text-xs">
            {course.level.charAt(0) + course.level.slice(1).toLowerCase()}
          </Badge>
        </div>
        <Progress value={progress} showLabel className="mb-3" />
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button className="w-full" asChild variant={status === 'COMPLETED' ? 'outline' : 'primary'}>
          <a href={`/learn/${course.id}`}>
            {status === 'COMPLETED' ? 'Review Course' : 'Continue Learning'}
            <ArrowRightIcon className="h-4 w-4 ml-1" />
          </a>
        </Button>
      </CardFooter>
    </Card>
  )
}

function CertificatesTab({ certificates }: { certificates: Certificate[] }) {
  if (certificates.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <AwardIcon className="mx-auto h-16 w-16 text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No certificates yet</h3>
          <p className="text-gray-500 mb-6">Complete courses to earn verified certificates</p>
          <Button asChild>
            <a href="/courses">Browse Courses</a>
          </Button>
        </CardContent>
      </Card>
    )
  }
  
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {certificates.map(certificate => (
        <CertificateCard key={certificate.id} certificate={certificate} />
      ))}
    </div>
  )
}

function CertificateCard({ certificate }: { certificate: Certificate }) {
  const { course, certificateNumber, issuedAt } = certificate
  
  return (
    <Card className="h-full">
      <div className="relative aspect-video overflow-hidden bg-gray-100">
        {course.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <AwardIcon className="h-12 w-12 text-gray-300" />
          </div>
        )}
        <div className="absolute bottom-2 left-2 right-2 bg-black/70 text-white px-3 py-2 rounded text-sm">
          Certificate #{certificateNumber.slice(0, 8).toUpperCase()}
        </div>
      </div>
      <CardContent className="p-4">
        <h4 className="font-semibold text-gray-900 mb-1 line-clamp-2">{course.title}</h4>
        <p className="text-sm text-gray-500">Issued {new Date(issuedAt).toLocaleDateString()}</p>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex gap-2">
        <Button variant="outline" size="sm" className="flex-1" asChild>
          <a href={`/certificates/${certificate.id}`}>View</a>
        </Button>
        <Button variant="outline" size="sm" className="flex-1" asChild>
          <a href={`/verify/${certificateNumber}`} target="_blank" rel="noopener noreferrer">
            <ExternalLinkIcon className="h-4 w-4" />
          </a>
        </Button>
      </CardFooter>
    </Card>
  )
}

function InternshipsTab({ applications }: { applications: InternshipApplication[] }) {
  const { addToast } = useToast()
  const [viewingApplication, setViewingApplication] = useState<InternshipApplication | null>(null)
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null)

  const handleWithdraw = async (applicationId: string) => {
    setWithdrawingId(applicationId)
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
        setViewingApplication(null)
        window.location.reload()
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
      setWithdrawingId(null)
    }
  }

  const canWithdraw = (status: string) => {
    return ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED'].includes(status)
  }

  if (applications.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <BriefcaseIcon className="mx-auto h-16 w-16 text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No applications yet</h3>
          <p className="text-gray-500 mb-6">Apply for internships to gain real-world experience</p>
          <Button asChild>
            <a href="/internships">Browse Internships</a>
          </Button>
        </CardContent>
      </Card>
    )
  }
  
  return (
    <>
      <div className="space-y-4">
        {applications.map(application => (
          <ApplicationCard 
            key={application.id} 
            application={application}
            onView={() => setViewingApplication(application)}
            onWithdraw={handleWithdraw}
            withdrawing={withdrawingId === application.id}
            canWithdraw={canWithdraw(application.status)}
          />
        ))}
      </div>

      {/* Application Detail Modal */}
      <ApplicationDetailModal
        application={viewingApplication}
        isOpen={!!viewingApplication}
        onClose={() => setViewingApplication(null)}
        onWithdraw={handleWithdraw}
      />
    </>
  )
}

function ApplicationDetailModal({
  application,
  isOpen,
  onClose,
  onWithdraw,
}: {
  application: InternshipApplication | null
  isOpen: boolean
  onClose: () => void
  onWithdraw: (id: string) => void
}) {
  if (!application || !isOpen) return null

  const { internship, status, submittedAt, coverLetter, resumeUrl, customAnswers } = application

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={internship.title}
      size="lg"
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{internship.title}</h3>
            <p className="text-gray-600">{internship.companyName}</p>
          </div>
          <Badge className={cn(
            'text-sm',
            statusColors[status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'
          )}>
            {status.replace('_', ' ')}
          </Badge>
        </div>

        {/* Details */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Internship Details</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <MapPinIcon className="h-4 w-4" />
                {internship.location}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <CalendarIcon className="h-4 w-4" />
                {internship.type}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <CalendarIcon className="h-4 w-4" />
                Applied: {formatDate(submittedAt)}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Your Application</h4>
            <div className="space-y-3">
              {coverLetter && (
                <div>
                  <p className="text-sm text-gray-500">Cover Letter</p>
                  <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-700 whitespace-pre-wrap max-h-32 overflow-y-auto">
                    {coverLetter}
                  </div>
                </div>
              )}
              {resumeUrl && (
                <div>
                  <p className="text-sm text-gray-500">Resume</p>
                  <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
                    <FileTextIcon className="h-4 w-4" />
                    View Resume
                    <DownloadIcon className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
              {customAnswers && Object.keys(customAnswers).length > 0 && (
                <div>
                  <p className="text-sm text-gray-500">Additional Answers</p>
                  <div className="space-y-2">
                    {Object.entries(customAnswers).map(([question, answer]) => (
                      <div key={question} className="bg-gray-50 p-3 rounded-lg text-sm">
                        <p className="font-medium text-gray-700">{question}</p>
                        <p className="text-gray-900 whitespace-pre-wrap">{answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Withdraw Button */}
        {['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED'].includes(status) && (
          <div className="pt-4 border-t border-gray-200">
            <Button 
              variant="danger" 
              className="w-full"
              onClick={() => {
                if (confirm('Are you sure you want to withdraw your application? This action cannot be undone.')) {
                  onWithdraw(application.id)
                  onClose()
                }
              }}
            >
              <XIcon className="h-4 w-4 mr-1" />
              Withdraw Application
            </Button>
          </div>
        )}
      </div>
    </Modal>
  )
}

const statusColors = {
  ACTIVE: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-green-100 text-green-800',
  DROPPED: 'bg-gray-100 text-gray-800',
  PENDING: 'bg-yellow-100 text-yellow-800',
  ACCEPTED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  UNDER_REVIEW: 'bg-blue-100 text-blue-800',
  SUBMITTED: 'bg-blue-100 text-blue-800',
  SHORTLISTED: 'bg-purple-100 text-purple-800',
  INTERVIEW_SCHEDULED: 'bg-indigo-100 text-indigo-800',
  OFFERED: 'bg-green-100 text-green-800',
  WITHDRAWN: 'bg-gray-100 text-gray-800',
}

interface ApplicationCardProps {
  application: InternshipApplication
  onView: () => void
  onWithdraw: (id: string) => void
  withdrawing: boolean
  canWithdraw: boolean
}

function ApplicationCard({ application, onView, onWithdraw, withdrawing, canWithdraw }: ApplicationCardProps) {
  const { internship, status, submittedAt } = application
  
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0" onClick={onView} style={{ cursor: 'pointer' }}>
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-semibold text-gray-900 truncate">{internship.title}</h4>
              <Badge className={statusColors[status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'}>
                {status.replace('_', ' ')}
              </Badge>
            </div>
            <p className="text-gray-600 text-sm">{internship.companyName}</p>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <ClockIcon className="h-4 w-4" />
                {internship.type}
              </span>
              <span className="flex items-center gap-1">
                <ClockIcon className="h-4 w-4" />
                {internship.location}
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="text-right">
              <p className="text-sm text-gray-500">Applied</p>
              <p className="font-medium text-gray-900">{new Date(application.submittedAt).toLocaleDateString()}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={onView}>
                <EyeIcon className="h-4 w-4" />
              </Button>
              {canWithdraw && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => onWithdraw(application.id)}
                  loading={withdrawing}
                  className="text-red-600 hover:text-red-700"
                >
                  <XIcon className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function AssessmentsTab({ assessments }: { assessments: Assessment[] }) {
  if (assessments.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <ClockIcon className="mx-auto h-16 w-16 text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No upcoming assessments</h3>
          <p className="text-gray-500">Assessments will appear here when available</p>
        </CardContent>
      </Card>
    )
  }
  
  return (
    <div className="space-y-4">
      {assessments.map(assessment => (
        <AssessmentCard key={assessment.id} assessment={assessment} />
      ))}
    </div>
  )
}

function AssessmentCard({ assessment }: { assessment: Assessment }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1">
            <h4 className="font-semibold text-gray-900">{assessment.title}</h4>
            <p className="text-sm text-gray-500 mt-1">{assessment.courseTitle}</p>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
              <span className="capitalize">{assessment.type.toLowerCase()}</span>
              <span>Passing: {assessment.passingScore}%</span>
              {assessment.timeLimit && (
                <span className="flex items-center gap-1">
                  <ClockIcon className="h-4 w-4" />
                  {Math.floor(assessment.timeLimit / 60)} min
                </span>
              )}
            </div>
          </div>
          <Button asChild variant="outline">
            <a href={`/assessments/${assessment.id}/take`}>Take Assessment</a>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}