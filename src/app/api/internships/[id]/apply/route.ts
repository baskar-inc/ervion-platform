import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/modules/auth/utils/requireAdmin'
import { handleError } from '@/lib/errors'
import { prisma } from '@/lib/prisma'
import { internshipIdParamSchema, submitApplicationSchema, SubmitApplicationInput } from '@/lib/validation'
import { revalidatePath } from 'next/cache'
import { Prisma } from '@prisma/client'
import { checkRateLimit, createRateLimitResponse } from '@/lib/rate-limit'
import { createServerSupabaseClient } from '@/lib/supabase/server'

// POST /api/internships/[id]/apply - Submit application
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAuth()
    const { id } = await params

    // P0 FINDING-001: Rate limiting - 5 req/min per user
    const rateLimitResult = await checkRateLimit('applyInternship', `user:${user.id}`)
    if (rateLimitResult && !rateLimitResult.success) {
      return createRateLimitResponse(rateLimitResult)
    }

    const idParsed = internshipIdParamSchema.safeParse({ id })
    if (!idParsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid internship ID', details: idParsed.error.flatten() } },
        { status: 400 }
      )
    }

    const body = await request.json()
    const parsed = submitApplicationSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.flatten() } },
        { status: 400 }
      )
    }
    
    const validatedData = parsed.data as SubmitApplicationInput

    // Check internship exists and is published
    const internship = await prisma.internship.findUnique({
      where: { id: idParsed.data.id },
    })

    if (!internship) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Internship not found' } },
        { status: 404 }
      )
    }

    if (!internship.isPublished) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'This internship is not accepting applications' } },
        { status: 403 }
      )
    }

    // Check deadline
    if (internship.deadline && new Date(internship.deadline) < new Date()) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Application deadline has passed' } },
        { status: 403 }
      )
    }

    // Check if already applied
    const existing = await prisma.internshipApplication.findUnique({
      where: { userId_internshipId: { userId: user.id, internshipId: internship.id } },
    })

    if (existing) {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: 'You have already applied to this internship' } },
        { status: 409 }
      )
    }

    // P0 FINDING-002: Server-side resume validation
    // Verify the resume file exists in storage and matches constraints
    let resumeUrl: string | null = null
    const resumeUrlValue = validatedData.resumeUrl
    if (typeof resumeUrlValue === 'string' && resumeUrlValue.trim() !== '') {
      const verification = await verifyResumeFile(user.id, resumeUrlValue)
      if (!verification.valid) {
        return NextResponse.json(
          { error: { code: 'INVALID_RESUME', message: verification.error || 'Resume file verification failed' } },
          { status: 400 }
        )
      }
      resumeUrl = resumeUrlValue
    }

    // Create application in transaction with notification
    const application = await prisma.$transaction(async (tx) => {
      // Create application
      const newApplication = await tx.internshipApplication.create({
        data: {
          userId: user.id,
          internshipId: internship.id,
          coverLetter: validatedData.coverLetter || null,
          resumeUrl,
          customAnswers: validatedData.customAnswers
            ? (validatedData.customAnswers as unknown as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          status: 'SUBMITTED',
        },
        include: {
          internship: {
            select: { id: true, title: true, companyName: true },
          },
        },
      })

      // Create notification for application submitted
      await tx.notification.create({
        data: {
          userId: user.id,
          type: 'APPLICATION_SUBMITTED',
          title: 'Application Submitted',
          message: `Your application for "${internship.title}" at ${internship.companyName} has been submitted.`,
          data: {
            applicationId: newApplication.id,
            internshipId: internship.id,
            internshipTitle: internship.title,
          },
        },
      })

      return newApplication
    })

    revalidatePath('/dashboard/applications')
    revalidatePath(`/internships/${internship.id}`)

    return NextResponse.json({
      application: {
        id: application.id,
        internshipId: application.internshipId,
        status: application.status,
        submittedAt: application.submittedAt,
        internship: application.internship,
      },
    }, { status: 201 })
  } catch (error) {
    const { error: message, details, statusCode } = handleError(error)
    return NextResponse.json({ error: { code: message, message, details } }, { status: statusCode })
  }
}

// P0 FINDING-002: Verify resume file exists in Supabase Storage and matches constraints
async function verifyResumeFile(userId: string, resumeUrl: string): Promise<{ valid: boolean; error?: string }> {
  try {
    // Extract storage path from URL
    // URL format: https://<project>.supabase.co/storage/v1/object/public/internship-resumes/<userId>/<filename>
    // or signed URL: https://<project>.supabase.co/storage/v1/object/sign/internship-resumes/<userId>/<filename>?token=...
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const bucketName = 'internship-resumes'
    
    // Parse the URL to get the path
    let path: string
    try {
      const url = new URL(resumeUrl)
      const pathPrefix = `/storage/v1/object/`
      const pathIndex = url.pathname.indexOf(pathPrefix)
      if (pathIndex === -1) {
        return { valid: false, error: 'Invalid resume URL format' }
      }
      // Get everything after the bucket name
      const afterPrefix = url.pathname.slice(pathIndex + pathPrefix.length)
      const bucketIndex = afterPrefix.indexOf(bucketName)
      if (bucketIndex === -1) {
        return { valid: false, error: 'Resume URL does not reference the correct bucket' }
      }
      path = afterPrefix.slice(bucketIndex + bucketName.length + 1) // +1 for the slash
    } catch {
      return { valid: false, error: 'Invalid resume URL' }
    }

    // Verify path prefix matches userId
    if (!path.startsWith(`${userId}/`)) {
      return { valid: false, error: 'Resume file path does not belong to user' }
    }

    // Use server-side Supabase client to check file metadata
    const supabase = createServerSupabaseClient()
    
    // Get file info using list (more reliable than head for private buckets)
    const { data: files, error } = await supabase.storage
      .from(bucketName)
      .list(userId, {
        limit: 100,
        offset: 0,
      })

    if (error) {
      console.error('Storage list error:', error)
      return { valid: false, error: 'Failed to verify resume file' }
    }

    const fileName = path.split('/').pop()
    const file = files?.find(f => f.name === fileName)
    
    if (!file) {
      return { valid: false, error: 'Resume file not found in storage' }
    }

    // Verify MIME type
    const allowedMimeTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]
    const mimetype = file.metadata?.mimetype
    if (!mimetype || !allowedMimeTypes.includes(mimetype)) {
      return { valid: false, error: 'Resume file type not allowed (must be PDF or DOCX)' }
    }

    // Verify file size (max 5MB)
    const maxSize = 5 * 1024 * 1024 // 5 MB
    if (file.metadata?.size && file.metadata.size > maxSize) {
      return { valid: false, error: 'Resume file exceeds 5 MB limit' }
    }

    return { valid: true }
  } catch (error) {
    console.error('Resume verification error:', error)
    return { valid: false, error: 'Resume verification failed' }
  }
}