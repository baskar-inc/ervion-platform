'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Label } from '@/components/ui/Label'
import { Badge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/Progress'
import { Alert } from '@/components/ui/Alert'
import { ArrowRightIcon, ArrowLeftIcon, ChevronRightIcon, FileTextIcon, UploadIcon, XIcon, CheckIcon, UserIcon, BriefcaseIcon, FileIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'
import { uploadResume, STORAGE_CONFIG } from '@/lib/storage'
import { submitApplicationSchema } from '@/lib/validation/application'
import { useToast } from '@/hooks/use-toast'

// Define the full wizard schema
const wizardSchema = z.object({
  // Step 1: Profile
  fullName: z.string().min(2, 'Full name is required').max(100),
  email: z.string().email('Invalid email address'),
  phone: z.string().max(20).optional().or(z.literal('')),
  linkedin: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  portfolio: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  education: z.string().max(2000).optional().or(z.literal('')),
  skills: z.string().max(1000).optional().or(z.literal('')),
  // Step 2: Cover Letter
  coverLetter: z.string().max(5000, 'Cover letter cannot exceed 5000 characters').optional().or(z.literal('')),
  // Step 3: Resume
  resumeFile: z.instanceof(File).optional().nullable(),
  resumeUrl: z.string().optional(),
  // Step 4: Custom Questions
  customAnswers: z.record(z.string()).optional(),
})

type WizardFormData = z.infer<typeof wizardSchema>

interface ApplicationWizardProps {
  internship: {
    id: string
    title: string
    companyName: string
    companyLogo: string | null
    location: string
    type: string
    duration: string
    stipend: string | null
    deadline: string
    customQuestions?: Array<{ id: string; question: string; required: boolean }>
  }
  userEmail: string
  userProfile: {
    full_name?: string
    education?: string
    skills?: string
    bio?: string
    avatar_url?: string
  } | null
}

const STEPS = [
  { id: 1, title: 'Profile', icon: UserIcon, description: 'Verify your information' },
  { id: 2, title: 'Cover Letter', icon: FileTextIcon, description: 'Tell us why you\'re a great fit' },
  { id: 3, title: 'Resume', icon: FileIcon, description: 'Upload your resume (PDF/DOCX, max 5MB)' },
  { id: 3, title: 'Resume', icon: FileIcon, description: 'Upload your resume (PDF/DOCX, max 5MB)' },
  { id: 4, title: 'Questions', icon: BriefcaseIcon, description: 'Answer custom questions' },
] as const

export function ApplicationWizard({ internship, userEmail, userProfile }: ApplicationWizardProps) {
  const router = useRouter()
  const { addToast } = useToast()
  const [currentStep, setCurrentStep] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [resumeUploading, setResumeUploading] = useState(false)
  const [resumeUrl, setResumeUrl] = useState<string | null>(null)
  const [resumeFileName, setResumeFileName] = useState<string | null>(null)

  const methods = useForm<WizardFormData>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      fullName: userProfile?.full_name || '',
      email: userEmail,
      phone: '',
      linkedin: '',
      portfolio: '',
      education: userProfile?.education || '',
      skills: userProfile?.skills || '',
      coverLetter: '',
      resumeFile: null,
      resumeUrl: '',
      customAnswers: {},
    },
    mode: 'onChange',
  })

  const { watch, setValue, getValues, trigger, formState: { errors, isValid } } = methods

  const watchedResumeFile = watch('resumeFile')

  // Handle resume file selection
  const handleResumeChange = useCallback(async (file: File | null) => {
    if (!file) {
      setValue('resumeFile', null)
      setValue('resumeUrl', '')
      setResumeUrl(null)
      setResumeFileName(null)
      return
    }

    // Client-side validation
    const allowedTypes = STORAGE_CONFIG.allowedMimeTypes
    if (!allowedTypes.includes(file.type as typeof allowedTypes[number])) {
      addToast({
        type: 'error',
        title: 'Invalid File Type',
        message: 'Only PDF and DOCX files are allowed.',
      })
      return
    }

    if (file.size > STORAGE_CONFIG.maxFileSize) {
      addToast({
        type: 'error',
        title: 'File Too Large',
        message: 'File size must not exceed 5 MB.',
      })
      return
    }

    setValue('resumeFile', file)
    setResumeFileName(file.name)
    setResumeUrl(null)
  }, [setValue, addToast])

  // Upload resume to Supabase Storage
  const handleResumeUpload = async (userId: string) => {
    const file = getValues('resumeFile')
    if (!file) return null

    setResumeUploading(true)
    try {
      const url = await uploadResume(file, userId)
      setResumeUrl(url)
      setValue('resumeUrl', url)
      addToast({
        type: 'success',
        title: 'Resume Uploaded',
        message: 'Your resume has been uploaded successfully.',
      })
      return url
    } catch (error) {
      const err = error as { code?: string; message?: string }
      if (err.code === 'INVALID_FILE_TYPE') {
        addToast({ type: 'error', title: 'Invalid File Type', message: 'Only PDF and DOCX files are allowed.' })
      } else if (err.code === 'FILE_TOO_LARGE') {
        addToast({ type: 'error', title: 'File Too Large', message: 'File must be smaller than 5 MB.' })
      } else if (err.code === 'PERMISSION_DENIED') {
        addToast({ type: 'error', title: 'Permission Denied', message: 'You do not have permission to upload files.' })
      } else {
        addToast({ type: 'error', title: 'Upload Failed', message: err.message || 'Failed to upload resume. Please try again.' })
      }
      return null
    } finally {
      setResumeUploading(false)
    }
  }

  // Validate current step
  const validateStep = async (step: number) => {
    switch (step) {
      case 1:
        return await trigger(['fullName', 'email'])
      case 2:
        return await trigger(['coverLetter'])
      case 3:
        return await trigger(['resumeFile'])
      case 4:
        // Custom questions are optional but if required, validate them
        return true
      default:
        return true
    }
  }

  // Navigation handlers
  const handleNext = async () => {
    const isValid = await validateStep(currentStep)
    if (isValid && currentStep < 4) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleSubmit = async (data: WizardFormData) => {
    setSubmitting(true)
    try {
      // Upload resume if file exists and not already uploaded
      let finalResumeUrl: string | undefined = data.resumeUrl
      if (data.resumeFile && !data.resumeUrl) {
        // Get user ID from session - we'll need to fetch it
        const userRes = await fetch('/api/auth/user')
        if (!userRes.ok) throw new Error('Not authenticated')
        const userData = await userRes.json()
        const uploadedUrl = await handleResumeUpload(userData.user.id)
        if (!uploadedUrl) throw new Error('Resume upload failed')
        finalResumeUrl = uploadedUrl || undefined
      }

      // Prepare application data
      const applicationData = {
        coverLetter: data.coverLetter || undefined,
        resumeUrl: finalResumeUrl || undefined,
        customAnswers: Object.keys(data.customAnswers || {}).length > 0 ? data.customAnswers : undefined,
      }

      // Submit application
      const res = await fetch(`/api/internships/${internship.id}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(applicationData),
      })

      const result = await res.json()

      if (!res.ok) {
        throw new Error(result.error?.message || 'Failed to submit application')
      }

      addToast({
        type: 'success',
        title: 'Application Submitted!',
        message: `Your application for "${internship.title}" has been submitted successfully.`,
      })

      router.push('/dashboard/applications')
      router.refresh()
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Submission Failed',
        message: error instanceof Error ? error.message : 'An unexpected error occurred. Please try again.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const isLastStep = currentStep === 4
  const isFirstStep = currentStep === 1

  // Get custom questions from internship
  const customQuestions = internship.customQuestions || []

  // Check for incomplete profile fields
  const requiredProfileFields = [
    { key: 'fullName', label: 'Full Name', value: methods.watch('fullName') || userProfile?.full_name },
    { key: 'email', label: 'Email', value: methods.watch('email') || userEmail },
    { key: 'education', label: 'Education', value: methods.watch('education') || userProfile?.education },
    { key: 'skills', label: 'Skills', value: methods.watch('skills') || userProfile?.skills },
    { key: 'bio', label: 'Bio', value: userProfile?.bio },
  ]

  const missingFields = requiredProfileFields.filter(field => !field.value || (typeof field.value === 'string' && field.value.trim() === ''))
  const hasIncompleteProfile = missingFields.length > 0

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Apply for {internship.title}</h1>
            <p className="text-gray-600 mt-1">{internship.companyName} • {internship.location}</p>
          </div>
          <Badge variant="outline" className={cn('text-sm', internship.type === 'REMOTE' ? 'bg-blue-100 text-blue-800' : internship.type === 'ONSITE' ? 'bg-green-100 text-green-800' : 'bg-purple-100 text-purple-800')}>
            {internship.type.charAt(0) + internship.type.slice(1).toLowerCase()}
          </Badge>
        </div>

        {/* Step Progress Indicator */}
        <div className="relative">
          <div className="absolute top-1/2 left-0 right-0 -translate-y-1/2 h-1 bg-gray-200" />
          <div className="relative flex justify-between">
            {STEPS.map((step, index) => (
              <div key={step.id} className="relative z-10 flex flex-col items-center">
                <div className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all',
                  index < currentStep - 1
                    ? 'bg-green-600 text-white'
                    : index === currentStep - 1
                    ? 'bg-indigo-600 text-white ring-4 ring-indigo-100'
                    : 'bg-gray-200 text-gray-500'
                )}>
                  {index < currentStep - 1 ? <CheckIcon className="h-5 w-5" /> : step.icon && <step.icon className="h-5 w-5" />}
                </div>
                <span className={cn(
                  'mt-2 text-xs font-medium text-center w-24',
                  index === currentStep - 1 ? 'text-indigo-600' : 'text-gray-500'
                )}>
                  {step.title}
                </span>
              </div>
            ))}
          </div>
        </div>

        <Progress value={(currentStep / 4) * 100} className="mt-4 h-2" />
        <p className="text-sm text-gray-500 text-center mt-2">Step {currentStep} of 4</p>
      </div>

      {/* Form */}
      <form onSubmit={methods.handleSubmit(handleSubmit)} className="space-y-6">
        {/* Step 1: Profile */}
        {currentStep === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Verify and update your profile details</CardDescription>
            </CardHeader>
            {hasIncompleteProfile && (
              <Alert variant="warning" className="mx-6 mt-4 border-amber-200 bg-amber-50">
                <div className="flex items-start gap-3">
                  <svg className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <div className="flex-1">
                    <h4 className="font-medium text-amber-900">Incomplete Profile</h4>
                    <p className="text-sm text-amber-800 mt-1">
                      Your profile is missing some recommended fields: <strong>{missingFields.map(f => f.label).join(', ')}</strong>.
                      You can still apply, but completing your profile improves your chances.
                    </p>
                    <p className="text-sm text-amber-700 mt-2">
                      You can update these later in your <a href="/dashboard/profile" className="underline hover:no-underline">profile settings</a>.
                    </p>
                  </div>
                </div>
              </Alert>
            )}
            <CardContent className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input
                    id="fullName"
                    {...methods.register('fullName')}
                    placeholder="John Doe"
                    error={errors.fullName?.message}
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    {...methods.register('email')}
                    placeholder="john@example.com"
                    disabled
                    className="bg-gray-50"
                    error={errors.email?.message}
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    {...methods.register('phone')}
                    placeholder="+1 (555) 000-0000"
                    error={errors.phone?.message}
                  />
                </div>
                <div>
                  <Label htmlFor="linkedin">LinkedIn Profile</Label>
                  <Input
                    id="linkedin"
                    {...methods.register('linkedin')}
                    placeholder="https://linkedin.com/in/username"
                    error={errors.linkedin?.message}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="portfolio">Portfolio / Website</Label>
                <Input
                  id="portfolio"
                  {...methods.register('portfolio')}
                  placeholder="https://yourportfolio.com"
                  error={errors.portfolio?.message}
                />
              </div>

              <div>
                <Label htmlFor="education">Education</Label>
                <Textarea
                  id="education"
                  {...methods.register('education')}
                  placeholder="Bachelor of Science in Computer Science, University XYZ, 2024"
                  rows={3}
                  error={errors.education?.message}
                />
              </div>

              <div>
                <Label htmlFor="skills">Skills (comma-separated)</Label>
                <Textarea
                  id="skills"
                  {...methods.register('skills')}
                  placeholder="React, TypeScript, Node.js, Python, AWS"
                  rows={2}
                  error={errors.skills?.message}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Cover Letter */}
        {currentStep === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Cover Letter</CardTitle>
              <CardDescription>Tell the hiring team why you're the perfect fit for this role (optional but recommended)</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                {...methods.register('coverLetter')}
                placeholder="Dear Hiring Team,\n\nI am writing to express my interest in..."
                rows={12}
                className="font-mono text-sm"
                error={errors.coverLetter?.message}
              />
              <p className="text-sm text-gray-500 mt-2 text-right">
                {methods.watch('coverLetter')?.length || 0} / 5000 characters
              </p>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Resume Upload */}
        {currentStep === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Resume Upload</CardTitle>
              <CardDescription>
                Upload your resume in PDF or DOCX format. Maximum file size: 5 MB.
                {resumeUrl && <span className="text-green-600 ml-2">✓ Resume uploaded successfully</span>}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="border-2 border-dashed rounded-lg p-8 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50"
                onClick={() => !resumeUploading && document.getElementById('resume-upload')?.click()}
                onKeyDown={(e) => e.key === 'Enter' && document.getElementById('resume-upload')?.click()}
                role="button"
                tabIndex={0}
                aria-label="Upload resume"
              >
                <input
                  id="resume-upload"
                  type="file"
                  accept=".pdf,.docx"
                  onChange={(e) => e.target.files?.[0] && handleResumeChange(e.target.files[0])}
                  className="hidden"
                  disabled={resumeUploading}
                />
                {resumeFileName ? (
                  <div className="flex items-center justify-center gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
                    <FileIcon className="h-8 w-8 text-green-600" />
                    <div className="text-left">
                      <p className="font-medium text-gray-900">{resumeFileName}</p>
                      <p className="text-sm text-gray-500">Click to replace</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleResumeChange(null)
                      }}
                      aria-label="Remove resume"
                    >
                      <XIcon className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <UploadIcon className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                    <p className="text-lg font-medium text-gray-900 mb-1">Upload your resume</p>
                    <p className="text-gray-500 mb-4">PDF or DOCX, max 5 MB</p>
                    <Button type="button" variant="outline" disabled={resumeUploading}>
                      {resumeUploading ? 'Uploading...' : 'Choose File'}
                    </Button>
                  </>
                )}
              </div>

              {resumeUploading && (
                <div className="space-y-2">
                  <Progress value={50} className="h-2" />
                  <p className="text-sm text-gray-500 text-center">Uploading resume...</p>
                </div>
              )}

              {!resumeFileName && (
                <Alert variant="info" className="text-sm">
                  <FileTextIcon className="h-4 w-4" />
                  <span>A resume is required to complete your application.</span>
                </Alert>
              )}

              <div className="text-sm text-gray-500 space-y-1">
                <p><strong>Allowed formats:</strong> PDF, DOCX</p>
                <p><strong>Maximum size:</strong> 5 MB</p>
                <p><strong>Storage:</strong> Files are stored securely in Supabase Storage with RLS policies.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Custom Questions */}
        {currentStep === 4 && (
          <Card>
            <CardHeader>
              <CardTitle>Additional Questions</CardTitle>
              <CardDescription>{customQuestions.length > 0 ? 'Please answer the following questions from the employer' : 'No additional questions for this internship'}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {customQuestions.length === 0 ? (
                <div className="text-center py-12">
                  <CheckIcon className="mx-auto h-16 w-16 text-green-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No additional questions</h3>
                  <p className="text-gray-500">This internship doesn't require any custom questions.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {customQuestions.map((question, index) => (
                    <div key={question.id}>
                      <Label htmlFor={`custom-${question.id}`} className="block">
                        <span className="font-medium text-gray-900">{question.question}</span>
                        {question.required && <span className="text-red-500 ml-1">*</span>}
                      </Label>
                      <Textarea
                        id={`custom-${question.id}`}
                        {...methods.register(`customAnswers.${question.id}`)}
                        placeholder="Your answer..."
                        rows={3}
                        required={question.required}
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between pt-4 border-t border-gray-200">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            disabled={isFirstStep}
            className={cn('gap-2', isFirstStep && 'invisible')}
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Back
          </Button>

          <div className="flex gap-3 ml-auto">
            {!isLastStep ? (
              <Button
                type="button"
                onClick={handleNext}
                disabled={submitting || resumeUploading}
              >
                Next
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={submitting || resumeUploading}
                size="lg"
              >
                {submitting ? 'Submitting...' : 'Submit Application'}
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}