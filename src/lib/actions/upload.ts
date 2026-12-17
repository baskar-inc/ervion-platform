'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { AppError } from '@/lib/errors'

// ============================================================================
// Configuration
// ============================================================================

const AVATAR_BUCKET = 'avatars'
const MAX_AVATAR_SIZE = 2 * 1024 * 1024 // 2 MB
const ALLOWED_AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
const ALLOWED_AVATAR_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const
const SIGNED_URL_EXPIRY_SECONDS = 15 * 60 // 15 minutes

// ============================================================================
// Types
// ============================================================================

export interface AvatarUploadUrlResult {
  uploadUrl: string
  publicUrl: string
  path: string
  expiresAt: string // ISO timestamp
}

export interface ProfileWithAvatar {
  id: string
  userId: string
  fullName: string
  avatarUrl: string | null
  bio: string | null
  education: string | null
  skills: string[]
  role: 'STUDENT' | 'ADMIN'
  timezone: string
  createdAt: string
  updatedAt: string
}

// ============================================================================
// Validation Helpers
// ============================================================================

function validateAvatarFile(filename: string, contentType: string): void {
  // Validate MIME type
  if (!ALLOWED_AVATAR_MIME_TYPES.includes(contentType as typeof ALLOWED_AVATAR_MIME_TYPES[number])) {
    throw new AppError('INVALID_FILE_TYPE', 'Only JPEG, PNG, and WebP images are allowed', 400)
  }

  // Validate file extension
  const extension = filename.split('.').pop()?.toLowerCase()
  if (!extension || !ALLOWED_AVATAR_EXTENSIONS.includes(extension as typeof ALLOWED_AVATAR_EXTENSIONS[number])) {
    throw new AppError('INVALID_FILE_EXTENSION', 'Only .jpg, .jpeg, .png, and .webp file extensions are allowed', 400)
  }
}

function generateAvatarFileName(originalName: string): string {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 10)
  const extension = originalName.split('.').pop()?.toLowerCase() || 'png'
  return `${timestamp}-${random}.${extension}`
}

function buildAvatarStoragePath(userId: string, fileName: string): string {
  return `${userId}/${fileName}`
}

function validatePathOwnership(path: string, userId: string): void {
  // Prevent path traversal - path must start with userId/
  if (!path.startsWith(`${userId}/`)) {
    throw new AppError('PATH_TRAVERSAL_DETECTED', 'Invalid path: cannot access other users\' files', 403)
  }
}

// ============================================================================
// Server Actions
// ============================================================================

/**
 * Gets a signed upload URL for avatar upload
 * 
 * @param userId - Authenticated user's ID
 * @param filename - Original filename (used for extension detection)
 * @param contentType - MIME type of the file
 * @returns Signed upload URL, public URL, storage path, and expiry
 * 
 * @throws AppError if validation fails or user not authenticated
 */
export async function getAvatarUploadUrl(
  userId: string,
  filename: string,
  contentType: string
): Promise<AvatarUploadUrlResult> {
  // Validate inputs
  if (!userId) {
    throw new AppError('MISSING_USER_ID', 'User ID is required', 401)
  }

  if (!filename || typeof filename !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'Filename is required', 400)
  }

  if (!contentType || typeof contentType !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'Content type is required', 400)
  }

  // Validate file type and extension
  validateAvatarFile(filename, contentType)

  // Generate unique filename and path
  const uniqueFileName = generateAvatarFileName(filename)
  const storagePath = buildAvatarStoragePath(userId, uniqueFileName)

  try {
    const supabase = createServerSupabaseClient()

    // Create signed upload URL (expires in 15 minutes)
    const { data, error } = await supabase.storage
      .from(AVATAR_BUCKET)
      .createSignedUploadUrl(storagePath, {
        upsert: false, // Prevent overwriting
      })

    if (error || !data?.signedUrl) {
      console.error('Signed avatar upload URL error:', error)
      throw new AppError('UPLOAD_URL_FAILED', 'Failed to create upload URL', 500)
    }

    // Get public URL pattern (for public bucket)
    const { data: urlData } = supabase.storage
      .from(AVATAR_BUCKET)
      .getPublicUrl(storagePath)

    const expiresAt = new Date(Date.now() + SIGNED_URL_EXPIRY_SECONDS * 1000).toISOString()

    return {
      uploadUrl: data.signedUrl,
      publicUrl: urlData.publicUrl,
      path: storagePath,
      expiresAt,
    }
  } catch (error) {
    // Re-throw our custom errors
    if (error instanceof Error && 'code' in error) {
      throw error
    }

    // Network or unexpected errors
    throw new AppError('NETWORK_ERROR', 'Failed to create upload URL. Please try again.', 503)
  }
}

/**
 * Finalizes avatar upload by verifying file exists and updating profile
 * 
 * @param userId - Authenticated user's ID
 * @param path - Storage path where file was uploaded
 * @returns Updated profile with new avatar URL
 * 
 * @throws AppError if file not found, path invalid, or user not authenticated
 */
export async function finalizeAvatarUpload(
  userId: string,
  path: string
): Promise<ProfileWithAvatar> {
  // Validate inputs
  if (!userId) {
    throw new AppError('MISSING_USER_ID', 'User ID is required', 401)
  }

  if (!path || typeof path !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'Storage path is required', 400)
  }

  // Security: Validate path ownership (prevent path traversal)
  validatePathOwnership(path, userId)

  try {
    const supabase = createServerSupabaseClient()

    // Verify file exists in storage
    const { data: fileData, error: fileError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .list(userId, {
        limit: 1,
        offset: 0,
        sortBy: { column: 'name', order: 'desc' },
      })

    if (fileError) {
      console.error('Storage list error:', fileError)
      throw new AppError('FILE_VERIFICATION_FAILED', 'Failed to verify uploaded file', 500)
    }

    // Check if the specific file exists
    const fileName = path.split('/').pop()
    const fileExists = fileData?.some(file => file.name === fileName)

    if (!fileExists) {
      throw new AppError('FILE_NOT_FOUND', 'Uploaded file not found. Please upload again.', 404)
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(AVATAR_BUCKET)
      .getPublicUrl(path)

    const publicUrl = urlData.publicUrl

    // Update profile with avatar URL
    const { data: profile, error: profileError } = await (supabase
      .from('profiles') as any)
      .update({ avatarUrl: publicUrl })
      .eq('id', userId)
      .select('id, user_id, full_name, avatar_url, bio, education, skills, role, timezone, created_at, updated_at')
      .single()

    if (profileError || !profile) {
      console.error('Profile update error:', profileError)
      throw new AppError('PROFILE_UPDATE_FAILED', 'Failed to update profile with avatar', 500)
    }

    return {
      id: profile.id,
      userId: profile.user_id,
      fullName: profile.full_name,
      avatarUrl: profile.avatar_url,
      bio: profile.bio,
      education: profile.education,
      skills: profile.skills,
      role: profile.role,
      timezone: profile.timezone,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at,
    }
  } catch (error) {
    // Re-throw our custom errors
    if (error instanceof Error && 'code' in error) {
      throw error
    }

    throw new AppError('FINALIZE_FAILED', 'Failed to finalize avatar upload', 500)
  }
}

/**
 * Deletes user's avatar from storage and clears profile avatarUrl
 * 
 * @param userId - Authenticated user's ID
 * @returns Updated profile with avatarUrl set to null
 * 
 * @throws AppError if user not authenticated or deletion fails
 */
export async function deleteAvatar(userId: string): Promise<ProfileWithAvatar> {
  // Validate inputs
  if (!userId) {
    throw new AppError('MISSING_USER_ID', 'User ID is required', 401)
  }

  try {
    const supabase = createServerSupabaseClient()

    // List user's avatar files
    const { data: files, error: listError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .list(userId, { limit: 100 })

    if (listError) {
      console.error('Storage list error:', listError)
      throw new AppError('LIST_FAILED', 'Failed to list avatar files', 500)
    }

    // Delete all avatar files for this user
    if (files && files.length > 0) {
      const pathsToDelete = files.map(file => `${userId}/${file.name}`)
      const { error: deleteError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .remove(pathsToDelete)

      if (deleteError) {
        console.error('Storage delete error:', deleteError)
        throw new AppError('DELETE_FAILED', 'Failed to delete avatar from storage', 500)
      }
    }

    // Update profile to remove avatar URL
    const { data: profile, error: profileError } = await (supabase
      .from('profiles') as any)
      .update({ avatarUrl: null })
      .eq('id', userId)
      .select('id, user_id, full_name, avatar_url, bio, education, skills, role, timezone, created_at, updated_at')
      .single()

    if (profileError || !profile) {
      console.error('Profile update error:', profileError)
      throw new AppError('PROFILE_UPDATE_FAILED', 'Failed to update profile after avatar deletion', 500)
    }

    return {
      id: profile.id,
      userId: profile.user_id,
      fullName: profile.full_name,
      avatarUrl: profile.avatar_url,
      bio: profile.bio,
      education: profile.education,
      skills: profile.skills,
      role: profile.role,
      timezone: profile.timezone,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at,
    }
  } catch (error) {
    // Re-throw our custom errors
    if (error instanceof Error && 'code' in error) {
      throw error
    }

    throw new AppError('DELETE_FAILED', 'Failed to delete avatar', 500)
  }
}

// ============================================================================
// Export Constants (for external validation)
// ============================================================================

export const AVATAR_STORAGE_CONFIG = {
  bucketName: AVATAR_BUCKET,
  maxFileSize: MAX_AVATAR_SIZE,
  allowedMimeTypes: ALLOWED_AVATAR_MIME_TYPES,
  allowedExtensions: ALLOWED_AVATAR_EXTENSIONS,
  signedUrlExpirySeconds: SIGNED_URL_EXPIRY_SECONDS,
} as const