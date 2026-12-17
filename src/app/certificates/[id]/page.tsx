'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { 
  AwardIcon, 
  DownloadIcon, 
  ExternalLinkIcon, 
  CheckCircleIcon,
  UserIcon,
  BookOpenIcon,
  CalendarIcon,
  QrCodeIcon,
  CopyIcon,
  LinkedInIcon,
  TwitterIcon
} from '@/components/ui/icons'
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
  user: {
    id: string
    email: string
    profile: { fullName: string | null; avatarUrl: string | null } | null
  }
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

export default function CertificateDetailPage() {
  const router = useRouter()
  const params = useParams()
  const certificateId = params.id as string
  
  const [certificate, setCertificate] = useState<Certificate | null>(null)
  const [loading, setLoading] = useState(true)
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('')
  
  const fetchCertificate = async () => {
    try {
      const res = await fetch(`/api/certificates/${certificateId}`)
      if (res.ok) {
        const data = await res.json()
        setCertificate(data.certificate)
        // Generate QR code URL using a QR code service
        setQrCodeUrl(`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(data.certificate.verificationUrl)}`)
      } else {
        router.push('/certificates')
      }
    } catch (error) {
      console.error('Failed to fetch certificate:', error)
      router.push('/certificates')
    } finally {
      setLoading(false)
    }
  }
  
  useEffect(() => {
    fetchCertificate()
  }, [certificateId, router])
  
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
      alert('Copied to clipboard!')
    } catch {
      alert('Failed to copy')
    }
  }
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    )
  }
  
  if (!certificate) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Certificate not found</h2>
          <Button variant="outline" onClick={() => router.push('/certificates')}>
            Back to Certificates
          </Button>
        </div>
      </div>
    )
  }
  
  const { course, certificateNumber, issuedAt, verificationUrl, issuedBy } = certificate
  
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Certificate Card */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 p-8 text-white relative overflow-hidden">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22%23ffffff%22 fill-opacity=%220.05%22%3E%3Cpath d=%22M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-50" />
            
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/20 rounded-full">
                  <AwardIcon className="h-10 w-10" />
                </div>
                <div>
                  <p className="text-indigo-100 text-sm font-medium">Certificate of Completion</p>
                  <p className="text-white font-bold text-xl">ERVION Technologies</p>
                </div>
              </div>
              <Badge variant="outline" className="border-white/30 text-white bg-white/10">
                Verified
              </Badge>
            </div>
          </div>
          
          {/* Certificate Body */}
          <div className="p-8 space-y-6">
            {/* Title */}
            <div className="text-center">
              <h1 className="text-3xl font-bold text-gray-900 mb-4">
                {course?.title || 'Certificate of Achievement'}
              </h1>
              <p className="text-gray-600 text-lg">
                This certifies that
              </p>
            </div>
            
            {/* Recipient */}
            <div className="text-center py-6 bg-gray-50 rounded-xl">
              <p className="text-2xl font-bold text-gray-900 mb-2">
                {certificate.user?.profile?.fullName || 'Student Name'}
              </p>
              <p className="text-gray-500">has successfully completed the course</p>
            </div>
            
            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                  <CalendarIcon className="h-4 w-4" />
                  <span>Issued</span>
                </div>
                <p className="font-semibold text-gray-900">{formatDate(issuedAt)}</p>
              </div>
              
              <div className="p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                  <CheckCircleIcon className="h-4 w-4" />
                  <span>Certificate No.</span>
                </div>
                <p className="font-semibold text-gray-900 font-mono text-sm">{certificateNumber}</p>
              </div>
              
              <div className="p-4 bg-gray-50 rounded-xl col-span-2">
                <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                  <BookOpenIcon className="h-4 w-4" />
                  <span>Course</span>
                </div>
                <p className="font-semibold text-gray-900">{course?.title || 'Standalone Certificate'}</p>
              </div>
              
              {issuedBy && (
                <div className="p-4 bg-gray-50 rounded-xl col-span-2">
                  <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                    <UserIcon className="h-4 w-4" />
                    <span>Issued by</span>
                  </div>
                  <p className="font-semibold text-gray-900">{issuedBy.profile?.fullName || 'ERVION Technologies'}</p>
                </div>
              )}
            </div>
            
            {/* QR Code & Verification */}
            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center justify-between gap-6 flex-wrap">
                <div className="flex-shrink-0">
                  <div className="bg-gray-100 p-4 rounded-lg">
                    <img 
                      src={qrCodeUrl} 
                      alt="Certificate QR Code" 
                      className="w-32 h-32"
                    />
                  </div>
                  <p className="text-center text-sm text-gray-500 mt-2">Scan to verify</p>
                </div>
                
                <div className="flex-1 min-w-[200px] space-y-3">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-500 mb-1">Verification URL</p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 text-sm text-gray-700 font-mono break-all">{verificationUrl}</code>
                      <Button variant="ghost" size="icon" onClick={() => copyToClipboard(verificationUrl)} aria-label="Copy verification URL">
                        <CopyIcon className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-500">
                    Verify this certificate at: <a href={verificationUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">verify.ervion.com/{certificateNumber}</a>
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Footer */}
          <div className="bg-gray-50 px-8 py-6 border-t border-gray-200">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <CheckCircleIcon className="h-4 w-4 text-green-600" />
                <span>This certificate is verifiable on the ERVION platform</span>
              </div>
              
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={() => handleDownload()}>
                  <DownloadIcon className="h-4 w-4 mr-1" />
                  Download PDF
                </Button>
                <Button variant="outline" onClick={() => handleShare('copy')}>
                  <ExternalLinkIcon className="h-4 w-4 mr-1" />
                  Share
                </Button>
              </div>
            </div>
          </div>
        </div>
        
        {/* Share Section */}
        <div className="mt-8 text-center">
          <p className="text-gray-600 mb-4">Share your achievement</p>
          <div className="flex items-center justify-center gap-3">
            <Button variant="outline" onClick={() => handleShare('linkedin')} className="flex items-center gap-2">
              <LinkedInIcon className="h-5 w-5" />
              LinkedIn
            </Button>
            <Button variant="outline" onClick={() => handleShare('twitter')} className="flex items-center gap-2">
              <TwitterIcon className="h-5 w-5" />
              Twitter
            </Button>
            <Button variant="outline" onClick={() => handleShare('copy')}>
              <CopyIcon className="h-5 w-5" />
              Copy Link
            </Button>
          </div>
        </div>
        
        <div className="mt-6 text-center">
          <Button variant="ghost" onClick={() => router.push('/certificates')}>
            ← Back to Certificates
          </Button>
        </div>
      </div>
    </div>
  )
  
  const handleDownload = () => {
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
}