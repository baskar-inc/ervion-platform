/**
 * Supabase Storage Upload Helper
 * 
 * Handles client-side resume uploads for internship applications.
 * Enforces file type and size validation before upload.
 * 
 * Bucket: internship-resumes (Private)
 * Path: {userId}/{timestamp}-{random}.{ext}
 * Max size: 5 MB
 * Allowed types: PDF, DOCX
 */

import { createBrowserSupabaseClient } from '@/lib/supabase/browser'

// ============================================================================
// Configuration
// ============================================================================

const BUCKET_NAME = 'internship-resumes'
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const

// P1 FINDING-003: Extension allowlist
const ALLOWED_EXTENSIONS = ['pdf', 'docx'] as const

// ============================================================================
// Types
// ============================================================================

export interface UploadResult {
  url: string
  path: string
  fileName: string
}

export interface UploadError extends Error {
  code?: string
  statusCode?: number
}

// ============================================================================
// Validation
// ============================================================================

/**
 * Validates file type, size, and extension before upload
 * @throws UploadError if validation fails
 */
function validateFile(file: File): void {
  // Check file type (MIME)
  if (!ALLOWED_MIME_TYPES.includes(file.type as typeof ALLOWED_MIME_TYPES[number])) {
    const error = new Error('Only PDF and DOCX files are allowed') as UploadError
    error.code = 'INVALID_FILE_TYPE'
    error.statusCode = 400
    throw error
  }

  // P1 FINDING-003: Check file extension against allowlist
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (!extension || !ALLOWED_EXTENSIONS.includes(extension as typeof ALLOWED_EXTENSIONS[number])) {
    const error = new Error('Only .pdf and .docx file extensions are allowed') as UploadError
    error.code = 'INVALID_FILE_EXTENSION'
    error.statusCode = 400
    throw error
  }

  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    const error = new Error('File size must not exceed 5 MB') as UploadError
    error.code = 'FILE_TOO_LARGE'
    error.statusCode = 400
    throw error
  }

  // Check for empty file
  if (file.size === 0) {
    const error = new Error('File is empty') as UploadError
    error.code = 'EMPTY_FILE'
    error.statusCode = 400
    throw error
  }
}

/**
 * Generates a unique filename: {timestamp}-{random}.{ext}
 */
function generateFileName(originalName: string): string {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 10)
  const extension = originalName.split('.').pop()?.toLowerCase() || 'pdf'
  return `${timestamp}-${random}.${extension}`
}

/**
 * Builds the storage path: {userId}/{filename}
 */
function buildStoragePath(userId: string, fileName: string): string {
  return `${userId}/${fileName}`
}

// ============================================================================
// Upload Function
// ============================================================================

/**
 * Uploads a resume file to Supabase Storage
 * 
 * @param file - File object from input[type="file"]
 * @param userId - Authenticated user's ID (from auth.uid())
 * @returns Promise resolving to public URL of uploaded file
 * @throws UploadError with code and user-friendly message
 * 
 * @example
 * ```tsx
 * const handleSubmit = async (file: File, userId: string) => {
 *   try {
 *     const resumeUrl = await uploadResume(file, userId)
 *     // Submit application with resumeUrl
 *   } catch (error) {
 *     if (error.code === 'INVALID_FILE_TYPE') {
 *       toast.error('Only PDF and DOCX files are allowed')
 *     } else if (error.code === 'INVALID_FILE_EXTENSION') {
 *       toast.error('Only .pdf and .docx file extensions are allowed')
 *     } else if (error.code === 'FILE_TOO_LARGE') {
 *       toast.error('File must be smaller than 5 MB')
 *     } else {
 *       toast.error('Upload failed. Please try again.')
 *     }
 *   }
 * }
 * ```
 */
export async function uploadResume(file: File, userId: string): Promise<string> {
  // Validate inputs
  if (!userId) {
    const error = new Error('User ID is required') as UploadError
    error.code = 'MISSING_USER_ID'
    error.statusCode = 401
    throw error
  }

  // Client-side validation (fast fail)
  validateFile(file)

  // Generate unique filename and path
  const fileName = generateFileName(file.name)
  const storagePath = buildStoragePath(userId, fileName)

  try {
    // Create Supabase client
    const supabase = createBrowserSupabaseClient()

    // Upload to storage
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false, // Prevent overwriting; user must delete first
        contentType: file.type,
      })

    if (error) {
      // Handle specific Supabase storage errors
      if (error.message.includes('File size')) {
        const uploadError = new Error('File size must not exceed 5 MB') as UploadError
        uploadError.code = 'FILE_TOO_LARGE'
        uploadError.statusCode = 400
        throw uploadError
      }

      if (error.message.includes('mime') || error.message.includes('type')) {
        const uploadError = new Error('Only PDF and DOCX files are allowed') as UploadError
        uploadError.code = 'INVALID_FILE_TYPE'
        uploadError.statusCode = 400
        throw uploadError
      }

      if (error.message.includes('row-level security') || error.message.includes('policy')) {
        const uploadError = new Error('You do not have permission to upload files') as UploadError
        uploadError.code = 'PERMISSION_DENIED'
        uploadError.statusCode = 403
        throw uploadError
      }

      if (error.message.includes('Bucket not found')) {
        const uploadError = new Error('Storage not configured. Please contact support.') as UploadError
        uploadError.code = 'BUCKET_NOT_FOUND'
        uploadError.statusCode = 500
        throw uploadError
      }

      // Generic upload error
      const uploadError = new Error(`Upload failed: ${error.message}`) as UploadError
      uploadError.code = 'UPLOAD_FAILED'
      uploadError.statusCode = 500
      throw uploadError
    }

    // Get public URL (for private buckets, this returns a signed URL pattern)
    // Note: For private buckets, getPublicUrl returns a URL that requires auth
    // The actual access is controlled by RLS policies
    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(data.path)

    return urlData.publicUrl
  } catch (error) {
    // Re-throw our custom errors
    if (error instanceof Error && 'code' in error) {
      throw error
    }

    // Network or unexpected errors
    const uploadError = new Error('Upload failed. Please check your connection and try again.') as UploadError
    uploadError.code = 'NETWORK_ERROR'
    uploadError.statusCode = 503
    throw uploadError
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Deletes a resume file from storage
 * Useful for re-upload scenarios
 */
export async function deleteResume(userId: string, fileName: string): Promise<void> {
  if (!userId) {
    const error = new Error('User ID is required') as UploadError
    error.code = 'MISSING_USER_ID'
    error.statusCode = 401
    throw error
  }

  const storagePath = buildStoragePath(userId, fileName)
  const supabase = createBrowserSupabaseClient()

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([storagePath])

  if (error) {
    const deleteError = new Error(`Failed to delete file: ${error.message}`) as UploadError
    deleteError.code = 'DELETE_FAILED'
    deleteError.statusCode = 500
    throw deleteError
  }
}

/**
 * Lists all resume files for a user
 */
export async function listUserResumes(userId: string): Promise<string[]> {
  if (!userId) {
    const error = new Error('User ID is required') as UploadError
    error.code = 'MISSING_USER_ID'
    error.statusCode = 401
    throw error
  }

  const supabase = createBrowserSupabaseClient()

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .list(userId, {
      limit: 100,
      offset: 0,
      sortBy: { column: 'created_at', order: 'desc' },
    })

  if (error) {
    const listError = new Error(`Failed to list files: ${error.message}`) as UploadError
    listError.code = 'LIST_FAILED'
    listError.statusCode = 500
    throw listError
  }

  return data?.map((file) => buildStoragePath(userId, file.name)) || []
}

/**
 * Creates a signed URL for temporary access to a private file
 * Useful for admin preview or time-limited downloads
 */
export async function createSignedResumeUrl(
  userId: string,
  fileName: string,
  expiresInSeconds = 3600 // 1 hour default
): Promise<string> {
  if (!userId) {
    const error = new Error('User ID is required') as UploadError
    error.code = 'MISSING_USER_ID'
    error.statusCode = 401
    throw error
  }

  const storagePath = buildStoragePath(userId, fileName)
  const supabase = createBrowserSupabaseClient()

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(storagePath, expiresInSeconds)

  if (error || !data?.signedUrl) {
    const signError = new Error(`Failed to create signed URL: ${error?.message}`) as UploadError
    signError.code = 'SIGNED_URL_FAILED'
    signError.statusCode = 500
    throw signError
  }

  return data.signedUrl
}

// ============================================================================
// Export Constants (for external validation)
// ============================================================================

export const STORAGE_CONFIG = {
  bucketName: BUCKET_NAME,
  maxFileSize: MAX_FILE_SIZE,
  allowedMimeTypes: ALLOWED_MIME_TYPES,
  // P1 FINDING-003: Export allowed extensions
  allowedExtensions: ALLOWED_EXTENSIONS,
} as const