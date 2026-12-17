/**
 * Tests for Supabase Storage Upload Helper
 * 
 * Tests the uploadResume function and validation logic
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { uploadResume, deleteResume, listUserResumes, createSignedResumeUrl, STORAGE_CONFIG } from '@/lib/storage'
import { createBrowserSupabaseClient } from '@/lib/supabase/browser'

// Mock the Supabase browser client
vi.mock('@/lib/supabase/browser', () => ({
  createBrowserSupabaseClient: vi.fn(),
}))

describe('Storage Upload Helper', () => {
  let mockSupabase: ReturnType<typeof createBrowserSupabaseClient>
  let mockStorageFrom: ReturnType<typeof mockSupabase.storage.from>
  let mockUpload: ReturnType<typeof mockStorageFrom.upload>
  let mockGetPublicUrl: ReturnType<typeof mockStorageFrom.getPublicUrl>
  let mockRemove: ReturnType<typeof mockStorageFrom.remove>
  let mockList: ReturnType<typeof mockStorageFrom.list>
  let mockCreateSignedUrl: ReturnType<typeof mockStorageFrom.createSignedUrl>

  beforeEach(() => {
    vi.clearAllMocks()

    // Setup mock chain
    mockUpload = vi.fn()
    mockGetPublicUrl = vi.fn()
    mockRemove = vi.fn()
    mockList = vi.fn()
    mockCreateSignedUrl = vi.fn()

    mockStorageFrom = {
      upload: mockUpload,
      getPublicUrl: mockGetPublicUrl,
      remove: mockRemove,
      list: mockList,
      createSignedUrl: mockCreateSignedUrl,
    }

    mockSupabase = {
      storage: {
        from: vi.fn().mockReturnValue(mockStorageFrom),
      },
    }

    ;(createBrowserSupabaseClient as vi.Mock).mockReturnValue(mockSupabase)
  })

  describe('STORAGE_CONFIG', () => {
    it('has correct configuration constants', () => {
      expect(STORAGE_CONFIG.bucketName).toBe('internship-resumes')
      expect(STORAGE_CONFIG.maxFileSize).toBe(5 * 1024 * 1024)
      expect(STORAGE_CONFIG.allowedMimeTypes).toEqual([
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ])
      expect(STORAGE_CONFIG.allowedExtensions).toEqual(['pdf', 'docx'])
    })
  })

  describe('uploadResume', () => {
    const validPdfFile = new File(['PDF content'], 'resume.pdf', { type: 'application/pdf' })
    const validDocxFile = new File(['DOCX content'], 'resume.docx', { 
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
    })
    const userId = 'user-123-uuid'

    it('uploads valid PDF file successfully', async () => {
      const mockPath = 'user-123-uuid/1703123456789-abc123.pdf'
      const mockPublicUrl = `https://example.supabase.co/storage/v1/object/public/internship-resumes/${mockPath}`

      mockUpload.mockResolvedValue({ data: { path: mockPath }, error: null })
      mockGetPublicUrl.mockReturnValue({ data: { publicUrl: mockPublicUrl } })

      const url = await uploadResume(validPdfFile, userId)

      expect(url).toBe(mockPublicUrl)
      expect(mockUpload).toHaveBeenCalledWith(
        expect.stringMatching(/^user-123-uuid\/\d+-[a-z0-9]+\.pdf$/),
        validPdfFile,
        expect.objectContaining({
          cacheControl: '3600',
          upsert: false,
          contentType: 'application/pdf',
        })
      )
      expect(mockGetPublicUrl).toHaveBeenCalledWith(mockPath)
    })

    it('uploads valid DOCX file successfully', async () => {
      const mockPath = 'user-123-uuid/1703123456789-abc123.docx'
      const mockPublicUrl = `https://example.supabase.co/storage/v1/object/public/internship-resumes/${mockPath}`

      mockUpload.mockResolvedValue({ data: { path: mockPath }, error: null })
      mockGetPublicUrl.mockReturnValue({ data: { publicUrl: mockPublicUrl } })

      const url = await uploadResume(validDocxFile, userId)

      expect(url).toBe(mockPublicUrl)
      expect(mockUpload).toHaveBeenCalledWith(
        expect.stringMatching(/^user-123-uuid\/\d+-[a-z0-9]+\.docx$/),
        validDocxFile,
        expect.objectContaining({ contentType: validDocxFile.type })
      )
    })

    it('rejects invalid file type (JPG)', async () => {
      const jpgFile = new File(['image content'], 'resume.jpg', { type: 'image/jpeg' })

      await expect(uploadResume(jpgFile, userId)).rejects.toThrow('Only PDF and DOCX files are allowed')
      await expect(uploadResume(jpgFile, userId)).rejects.toMatchObject({
        code: 'INVALID_FILE_TYPE',
        statusCode: 400,
      })
      expect(mockUpload).not.toHaveBeenCalled()
    })

    it('rejects invalid file type (PNG)', async () => {
      const pngFile = new File(['image content'], 'resume.png', { type: 'image/png' })

      await expect(uploadResume(pngFile, userId)).rejects.toThrow('Only PDF and DOCX files are allowed')
      expect(mockUpload).not.toHaveBeenCalled()
    })

    it('rejects invalid file type (TXT)', async () => {
      const txtFile = new File(['text content'], 'resume.txt', { type: 'text/plain' })

      await expect(uploadResume(txtFile, userId)).rejects.toThrow('Only PDF and DOCX files are allowed')
      expect(mockUpload).not.toHaveBeenCalled()
    })

    it('rejects file exceeding 5 MB limit', async () => {
      // Create a 6 MB file
      const largeFile = new File([new ArrayBuffer(6 * 1024 * 1024)], 'resume.pdf', { type: 'application/pdf' })

      await expect(uploadResume(largeFile, userId)).rejects.toThrow('File size must not exceed 5 MB')
      await expect(uploadResume(largeFile, userId)).rejects.toMatchObject({
        code: 'FILE_TOO_LARGE',
        statusCode: 400,
      })
      expect(mockUpload).not.toHaveBeenCalled()
    })

    it('rejects empty file', async () => {
      const emptyFile = new File([''], 'resume.pdf', { type: 'application/pdf' })

      await expect(uploadResume(emptyFile, userId)).rejects.toThrow('File is empty')
      await expect(uploadResume(emptyFile, userId)).rejects.toMatchObject({
        code: 'EMPTY_FILE',
        statusCode: 400,
      })
      expect(mockUpload).not.toHaveBeenCalled()
    })

    it('rejects missing userId', async () => {
      await expect(uploadResume(validPdfFile, '')).rejects.toThrow('User ID is required')
      await expect(uploadResume(validPdfFile, '')).rejects.toMatchObject({
        code: 'MISSING_USER_ID',
        statusCode: 401,
      })
      expect(mockUpload).not.toHaveBeenCalled()
    })

    it('handles Supabase upload error - file size limit', async () => {
      mockUpload.mockResolvedValue({ 
        data: null, 
        error: { message: 'File size exceeds bucket limit' } 
      })

      await expect(uploadResume(validPdfFile, userId)).rejects.toThrow('File size must not exceed 5 MB')
      await expect(uploadResume(validPdfFile, userId)).rejects.toMatchObject({
        code: 'FILE_TOO_LARGE',
        statusCode: 400,
      })
    })

    it('handles Supabase upload error - MIME type not allowed', async () => {
      mockUpload.mockResolvedValue({ 
        data: null, 
        error: { message: 'Mime type not allowed' } 
      })

      await expect(uploadResume(validPdfFile, userId)).rejects.toThrow('Only PDF and DOCX files are allowed')
      await expect(uploadResume(validPdfFile, userId)).rejects.toMatchObject({
        code: 'INVALID_FILE_TYPE',
        statusCode: 400,
      })
    })

    it('handles Supabase upload error - RLS policy violation', async () => {
      mockUpload.mockResolvedValue({ 
        data: null, 
        error: { message: 'new row violates row-level security policy' } 
      })

      await expect(uploadResume(validPdfFile, userId)).rejects.toThrow('You do not have permission to upload files')
      await expect(uploadResume(validPdfFile, userId)).rejects.toMatchObject({
        code: 'PERMISSION_DENIED',
        statusCode: 403,
      })
    })

    it('handles Supabase upload error - bucket not found', async () => {
      mockUpload.mockResolvedValue({ 
        data: null, 
        error: { message: 'Bucket not found' } 
      })

      await expect(uploadResume(validPdfFile, userId)).rejects.toThrow('Storage not configured. Please contact support.')
      await expect(uploadResume(validPdfFile, userId)).rejects.toMatchObject({
        code: 'BUCKET_NOT_FOUND',
        statusCode: 500,
      })
    })

    it('handles generic Supabase upload error', async () => {
      mockUpload.mockResolvedValue({ 
        data: null, 
        error: { message: 'Network error' } 
      })

      await expect(uploadResume(validPdfFile, userId)).rejects.toThrow('Upload failed: Network error')
      await expect(uploadResume(validPdfFile, userId)).rejects.toMatchObject({
        code: 'UPLOAD_FAILED',
        statusCode: 500,
      })
    })

    it('handles network/unexpected errors', async () => {
      mockUpload.mockRejectedValue(new Error('Network request failed'))

      await expect(uploadResume(validPdfFile, userId)).rejects.toThrow('Upload failed. Please check your connection and try again.')
      await expect(uploadResume(validPdfFile, userId)).rejects.toMatchObject({
        code: 'NETWORK_ERROR',
        statusCode: 503,
      })
    })

    it('generates unique filenames with timestamp and random suffix', async () => {
      mockUpload.mockResolvedValue({ data: { path: 'user-123-uuid/1703123456789-abc123.pdf' }, error: null })
      mockGetPublicUrl.mockReturnValue({ data: { publicUrl: 'https://example.com/file.pdf' } })

      await uploadResume(validPdfFile, userId)
      await uploadResume(validPdfFile, userId)

      // Should have been called twice with different paths
      expect(mockUpload).toHaveBeenCalledTimes(2)
      const firstCall = mockUpload.mock.calls[0][0]
      const secondCall = mockUpload.mock.calls[1][0]
      expect(firstCall).not.toBe(secondCall)
      expect(firstCall).toMatch(/^user-123-uuid\/\d+-[a-z0-9]+\.pdf$/)
      expect(secondCall).toMatch(/^user-123-uuid\/\d+-[a-z0-9]+\.pdf$/)
    })
  })

  describe('deleteResume', () => {
    const userId = 'user-123-uuid'
    const fileName = '1703123456789-abc123.pdf'

    it('deletes file successfully', async () => {
      mockRemove.mockResolvedValue({ data: null, error: null })

      await deleteResume(userId, fileName)

      expect(mockRemove).toHaveBeenCalledWith([`${userId}/${fileName}`])
    })

    it('rejects missing userId', async () => {
      await expect(deleteResume('', fileName)).rejects.toThrow('User ID is required')
      await expect(deleteResume('', fileName)).rejects.toMatchObject({
        code: 'MISSING_USER_ID',
        statusCode: 401,
      })
      expect(mockRemove).not.toHaveBeenCalled()
    })

    it('handles Supabase delete error', async () => {
      mockRemove.mockResolvedValue({ 
        data: null, 
        error: { message: 'File not found' } 
      })

      await expect(deleteResume(userId, fileName)).rejects.toThrow('Failed to delete file: File not found')
      await expect(deleteResume(userId, fileName)).rejects.toMatchObject({
        code: 'DELETE_FAILED',
        statusCode: 500,
      })
    })
  })

  describe('listUserResumes', () => {
    const userId = 'user-123-uuid'

    it('lists user resume files', async () => {
      const mockFiles = [
        { name: '1703123456789-abc123.pdf', id: '1' },
        { name: '1703123456790-def456.docx', id: '2' },
      ]
      mockList.mockResolvedValue({ data: mockFiles, error: null })

      const paths = await listUserResumes(userId)

      expect(paths).toEqual([
        `${userId}/1703123456789-abc123.pdf`,
        `${userId}/1703123456790-def456.docx`,
      ])
      expect(mockList).toHaveBeenCalledWith(userId, expect.objectContaining({
        limit: 100,
        offset: 0,
        sortBy: { column: 'created_at', order: 'desc' },
      }))
    })

    it('returns empty array when no files', async () => {
      mockList.mockResolvedValue({ data: [], error: null })

      const paths = await listUserResumes(userId)

      expect(paths).toEqual([])
    })

    it('rejects missing userId', async () => {
      await expect(listUserResumes('')).rejects.toThrow('User ID is required')
      await expect(listUserResumes('')).rejects.toMatchObject({
        code: 'MISSING_USER_ID',
        statusCode: 401,
      })
      expect(mockList).not.toHaveBeenCalled()
    })

    it('handles Supabase list error', async () => {
      mockList.mockResolvedValue({ 
        data: null, 
        error: { message: 'Permission denied' } 
      })

      await expect(listUserResumes(userId)).rejects.toThrow('Failed to list files: Permission denied')
      await expect(listUserResumes(userId)).rejects.toMatchObject({
        code: 'LIST_FAILED',
        statusCode: 500,
      })
    })
  })

  describe('createSignedResumeUrl', () => {
    const userId = 'user-123-uuid'
    const fileName = '1703123456789-abc123.pdf'

    it('creates signed URL successfully', async () => {
      const signedUrl = 'https://example.supabase.co/storage/v1/object/sign/internship-resumes/user-123-uuid/file.pdf?token=abc'
      mockCreateSignedUrl.mockResolvedValue({ data: { signedUrl }, error: null })

      const url = await createSignedResumeUrl(userId, fileName, 3600)

      expect(url).toBe(signedUrl)
      expect(mockCreateSignedUrl).toHaveBeenCalledWith(`${userId}/${fileName}`, 3600)
    })

    it('uses default expiry of 1 hour', async () => {
      mockCreateSignedUrl.mockResolvedValue({ data: { signedUrl: 'https://example.com/signed' }, error: null })

      await createSignedResumeUrl(userId, fileName)

      expect(mockCreateSignedUrl).toHaveBeenCalledWith(`${userId}/${fileName}`, 3600)
    })

    it('rejects missing userId', async () => {
      await expect(createSignedResumeUrl('', fileName)).rejects.toThrow('User ID is required')
      await expect(createSignedResumeUrl('', fileName)).rejects.toMatchObject({
        code: 'MISSING_USER_ID',
        statusCode: 401,
      })
      expect(mockCreateSignedUrl).not.toHaveBeenCalled()
    })

    it('handles Supabase signed URL error', async () => {
      mockCreateSignedUrl.mockResolvedValue({ 
        data: { signedUrl: null }, 
        error: { message: 'File not found' } 
      })

      await expect(createSignedResumeUrl(userId, fileName)).rejects.toThrow('Failed to create signed URL: File not found')
      await expect(createSignedResumeUrl(userId, fileName)).rejects.toMatchObject({
        code: 'SIGNED_URL_FAILED',
        statusCode: 500,
      })
    })
  })
})