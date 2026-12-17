import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { CheckCircleIcon, XCircleIcon, AwardIcon, CalendarIcon, UserIcon, BookOpenIcon, ClockIcon, ShieldIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'

interface VerificationResult {
  valid: boolean
  certificate: {
    number: string
    userName: string
    courseTitle: string
    issuedAt: string
    issuedBy: string | null
  } | null
}

interface VerifyPageProps {
  params: Promise<{ certificateNumber: string }>
}

export async function generateMetadata({ params }: VerifyPageProps): Promise<Metadata> {
  const { certificateNumber } = await params
  return {
    title: `Verify Certificate ${certificateNumber} - ERVION`,
    description: `Verify the authenticity of certificate ${certificateNumber} issued by ERVION Technologies`,
    openGraph: {
      title: `Certificate Verification - ${certificateNumber}`,
      description: `Verify the authenticity of this ERVION certificate`,
      type: 'website',
    },
  }
}

export default async function VerifyPage({ params }: VerifyPageProps) {
  const { certificateNumber } = await params
  
  const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/certificates/verify/${certificateNumber}`, {
    next: { revalidate: 60 }, // Cache for 60 seconds
  })
  
  if (!res.ok) {
    notFound()
  }
  
  const data: VerificationResult = await res.json()
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }
  
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-indigo-100 mb-4">
            <AwardIcon className="h-10 w-10 text-indigo-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Certificate Verification</h1>
          <p className="text-gray-600">ERVION Technologies</p>
        </div>
        
        {/* Status Badge */}
        <div className="text-center mb-8">
          <Badge 
            className={cn(
              'text-lg px-6 py-3',
              data.valid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            )}
          >
            {data.valid ? (
              <>
                <CheckCircleIcon className="h-5 w-5 mr-2" />
                Valid Certificate
              </>
            ) : (
              <>
                <XCircleIcon className="h-5 w-5 mr-2" />
                Invalid Certificate
              </>
            )}
          </Badge>
        </div>
        
        {data.valid && data.certificate && (
          <>
            {/* Certificate Details */}
            <Card className="mb-6">
              <CardHeader className="border-b border-gray-200">
                <CardTitle className="flex items-center gap-2">
                  <ShieldIcon className="h-6 w-6" />
                  Certificate Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <CheckCircleIcon className="h-4 w-4" />
                      Status
                    </p>
                    <p className="font-semibold text-green-700">Verified</p>
                  </div>
                  
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <CalendarIcon className="h-4 w-4" />
                      Issued
                    </p>
                    <p className="font-semibold text-gray-900">{formatDate(data.certificate.issuedAt)}</p>
                  </div>
                </div>
                
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 flex items-center gap-1 mb-1">
                    <ShieldIcon className="h-4 w-4" />
                    Certificate Number
                  </p>
                  <p className="font-semibold text-gray-900 font-mono text-lg">{data.certificate.number}</p>
                </div>
                
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 flex items-center gap-1 mb-1">
                    <UserIcon className="h-4 w-4" />
                    Recipient
                  </p>
                  <p className="font-semibold text-gray-900 text-lg">{data.certificate.userName}</p>
                </div>
                
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 flex items-center gap-1 mb-1">
                    <BookOpenIcon className="h-4 w-4" />
                    Course
                  </p>
                  <p className="font-semibold text-gray-900 text-lg">{data.certificate.courseTitle}</p>
                </div>
                
                {data.certificate.issuedBy && (
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500 flex items-center gap-1 mb-1">
                      <UserIcon className="h-4 w-4" />
                      Issued By
                    </p>
                    <p className="font-semibold text-gray-900">{data.certificate.issuedBy}</p>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Verification Info */}
            <Card className="border-green-200 bg-green-50">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-green-100 rounded-full flex-shrink-0">
                    <CheckCircleIcon className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-green-800 mb-1">Certificate Verified</h3>
                    <p className="text-green-700 text-sm">
                      This certificate has been verified and is authentic. It was issued by ERVION Technologies 
                      and can be verified at any time using the certificate number above.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
        
        {!data.valid && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-red-100 rounded-full flex-shrink-0">
                  <XCircleIcon className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-red-800 mb-1">Certificate Not Found</h3>
                  <p className="text-red-700 text-sm">
                    No valid certificate was found with the number <code className="font-mono bg-red-100 px-1.5 py-0.5 rounded">{certificateNumber}</code>. 
                    This certificate may be invalid, revoked, or the number may be incorrect.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Verification performed on {new Date().toLocaleDateString()}</p>
          <p className="mt-1">
            <a href="/" className="text-indigo-600 hover:underline">ERVION Technologies</a> - 
            Building careers through education
          </p>
        </div>
      </div>
    </div>
  )
}