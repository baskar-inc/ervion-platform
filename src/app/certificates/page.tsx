'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardFooter } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { AwardIcon, DownloadIcon, ExternalLinkIcon, ClockIcon, BookOpenIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'

interface Certificate {
  id: string
  userId: string
  courseId: string
  certificateNumber: string
  issuedAt: string
  verifiedAt: string | null
  issuedById: string | null
  issuedWithoutCourse: boolean
  course: {
    id: string
    title: string
    slug: string
    thumbnailUrl: string | null
  } | null
  issuedBy: {
    id: string
    profile: { fullName: string | null }
  } | null
  verificationUrl: string
}

export default function CertificatesPage() {
  const router = useRouter()
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [loading, setLoading] = useState(true)
  
  const fetchCertificates = async () => {
    try {
      const res = await fetch('/api/certificates')
      if (res.ok) {
        const data = await res.json()
        setCertificates(data.certificates || [])
      } else {
        router.push('/login')
      }
    } catch (error) {
      console.error('Failed to fetch certificates:', error)
    } finally {
      setLoading(false)
    }
  }
  
  useEffect(() => {
    fetchCertificates()
  }, [router])
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }
  
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      alert('Certificate link copied to clipboard!')
    } catch {
      alert('Failed to copy link')
    }
  }
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex items-center">
                <h1 className="text-xl font-bold text-gray-900">My Certificates</h1>
              </div>
            </div>
          </div>
        </nav>
        <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <CertificateCardSkeleton key={i} />
            ))}
          </div>
        </main>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">My Certificates</h1>
            </div>
          </div>
        </div>
      </nav>
      
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Earned Certificates</h2>
          <p className="text-gray-600">
            {certificates.length} certificate{certificates.length !== 1 ? 's' : ''} earned
          </p>
        </div>
        
        {certificates.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <AwardIcon className="mx-auto h-16 w-16 text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No certificates yet</h3>
              <p className="text-gray-500 mb-6 max-w-md mx-auto">
                Complete courses and pass assessments to earn verified certificates that you can share with employers.
              </p>
              <Button asChild>
                <a href="/courses">Browse Courses</a>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {certificates.map(certificate => (
              <CertificateCard key={certificate.id} certificate={certificate} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

function CertificateCard({ certificate }: { certificate: Certificate }) {
  const { course, certificateNumber, issuedAt, verificationUrl } = certificate
  
  const handleDownload = async () => {
    // In a real app, this would generate a PDF
    alert('PDF download would be implemented here')
  }
  
  const handleShare = async (platform: 'linkedin' | 'twitter' | 'copy') => {
    const url = verificationUrl
    const text = `I just earned a certificate for ${course?.title || 'a course'} from ERVION!`
    
    switch (platform) {
      case 'linkedin':
        window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank')
        break
      case 'twitter':
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank')
        break
      case 'copy':
        await navigator.clipboard.writeText(url)
        alert('Certificate link copied to clipboard!')
        break
    }
  }
  
  return (
    <Card className="h-full group">
      <div className="relative aspect-video overflow-hidden bg-gray-100">
        {course?.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <AwardIcon className="h-16 w-16 text-gray-300" />
          </div>
        )}
        <div className="absolute bottom-3 left-3 right-3">
          <Badge className="bg-white/90 backdrop-blur text-gray-900 px-3 py-1">
            #{certificateNumber.slice(0, 8).toUpperCase()}
          </Badge>
        </div>
      </div>
      
      <CardContent className="p-4">
        <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">
          {course?.title || 'Standalone Certificate'}
        </h3>
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
          <ClockIcon className="h-4 w-4" />
          <span>Issued {formatDate(issuedAt)}</span>
        </div>
        <p className="text-xs text-gray-400 font-mono truncate">
          {certificateNumber}
        </p>
      </CardContent>
      
      <CardFooter className="p-4 pt-0 space-y-2">
        <Button className="w-full" variant="outline" asChild>
          <a href={`/certificates/${certificate.id}`}>View Certificate</a>
        </Button>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={() => handleDownload()} aria-label="Download PDF">
            <DownloadIcon className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleShare('copy')} aria-label="Copy link">
            <ExternalLinkIcon className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleShare('linkedin')} aria-label="Share on LinkedIn">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
            </svg>
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleShare('twitter')} aria-label="Share on Twitter">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}

function CertificateCardSkeleton() {
  return (
    <Card className="animate-pulse">
      <div className="aspect-video bg-gray-200" />
      <CardContent className="p-4 space-y-3">
        <div className="h-6 bg-gray-200 rounded w-3/4" />
        <div className="h-4 bg-gray-200 rounded w-1/2" />
        <div className="h-3 bg-gray-200 rounded w-1/3" />
      </CardContent>
      <CardFooter className="p-4 pt-0 space-y-2">
        <div className="h-10 bg-gray-200 rounded w-full" />
        <div className="flex gap-2">
          <div className="h-10 bg-gray-200 rounded w-10" />
          <div className="h-10 bg-gray-200 rounded w-10" />
          <div className="h-10 bg-gray-200 rounded w-10" />
          <div className="h-10 bg-gray-200 rounded w-10" />
        </div>
      </CardFooter>
    </Card>
  )
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}