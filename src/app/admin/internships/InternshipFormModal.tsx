'use client'

import { useEffect, useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { XIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'
import { useToast } from '@/hooks/use-toast'
import { AdminInternship } from './admin-internships-types'

const internshipSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  companyName: z.string().min(2, 'Company name must be at least 2 characters').max(200),
  companyLogo: z.string().url('Company logo must be a valid URL').optional().or(z.literal('')),
  location: z.string().min(2, 'Location must be at least 2 characters').max(200),
  type: z.enum(['REMOTE', 'ONSITE', 'HYBRID']),
  duration: z.string().min(1, 'Duration is required').max(100),
  stipend: z.string().max(100).optional().or(z.literal('')),
  description: z.string().min(50, 'Description must be at least 50 characters').max(10000),
  requirements: z.array(z.string()).min(1, 'At least one requirement is required'),
  applicationUrl: z.string().url('Application URL must be a valid URL').optional().or(z.literal('')),
  deadline: z.string().optional(),
  isPublished: z.boolean(),
})

type InternshipFormData = z.output<typeof internshipSchema>

interface InternshipFormModalProps {
  isOpen: boolean
  onClose: () => void
  internship: AdminInternship | null
  onSave: (data: InternshipFormData) => Promise<void>
}

const TYPE_OPTIONS = [
  { value: 'REMOTE', label: 'Remote' },
  { value: 'ONSITE', label: 'On-site' },
  { value: 'HYBRID', label: 'Hybrid' },
] as { value: string; label: string }[]

export function InternshipFormModal({ isOpen, onClose, internship, onSave }: InternshipFormModalProps) {
  const { addToast } = useToast()
  const [saving, setSaving] = useState(false)
  const isEditing = !!internship

  const form = useForm<InternshipFormData>({
    resolver: zodResolver(internshipSchema),
    defaultValues: {
      title: '',
      companyName: '',
      companyLogo: '',
      location: '',
      type: 'REMOTE',
      duration: '',
      stipend: '',
      description: '',
      requirements: [''],
      applicationUrl: '',
      deadline: '',
      isPublished: false,
    },
    mode: 'onChange',
  })

  const requirements = form.watch('requirements')
  const addRequirement = () => form.setValue('requirements', [...requirements, ''])
  const removeRequirement = (index: number) => form.setValue('requirements', requirements.filter((_, i) => i !== index))

  useEffect(() => {
    if (isOpen) {
      if (internship) {
        form.reset({
          title: internship.title,
          companyName: internship.companyName,
          companyLogo: internship.companyLogo || '',
          location: internship.location,
          type: internship.type,
          duration: internship.duration,
          stipend: internship.stipend || '',
          description: internship.description,
          requirements: internship.requirements.length > 0 ? internship.requirements : [''],
          applicationUrl: internship.applicationUrl || '',
          deadline: internship.deadline ? internship.deadline.split('T')[0] : '',
          isPublished: internship.isPublished,
        })
      } else {
        form.reset({
          title: '',
          companyName: '',
          companyLogo: '',
          location: '',
          type: 'REMOTE',
          duration: '',
          stipend: '',
          description: '',
          requirements: [''],
          applicationUrl: '',
          deadline: '',
          isPublished: false,
        })
      }
    }
  }, [isOpen, internship, form])

  const onSubmit = async (data: InternshipFormData) => {
    setSaving(true)
    try {
      await onSave(data)
      addToast({ type: 'success', title: isEditing ? 'Internship Updated' : 'Internship Created', message: isEditing ? 'The internship has been updated successfully.' : 'The internship has been created successfully.' })
      onClose()
    } catch (error) {
      addToast({ type: 'error', title: isEditing ? 'Update Failed' : 'Create Failed', message: error instanceof Error ? error.message : 'An unexpected error occurred' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl">
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">{isEditing ? 'Edit Internship' : 'Create Internship'}</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <XIcon className="h-6 w-6" />
            </button>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-4 lg:col-span-1">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Title *</label>
                <Input {...form.register('title')} placeholder="Software Engineering Intern" error={form.formState.errors.title?.message} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Company Name *</label>
                <Input {...form.register('companyName')} placeholder="TechCorp Inc." error={form.formState.errors.companyName?.message} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Company Logo URL</label>
                <Input {...form.register('companyLogo')} placeholder="https://example.com/logo.png" error={form.formState.errors.companyLogo?.message} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Location *</label>
                <Input {...form.register('location')} placeholder="San Francisco, CA" error={form.formState.errors.location?.message} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Type *</label>
                <Select
                  {...form.register('type')}
                  options={TYPE_OPTIONS}
                  placeholder="Select type"
                  error={form.formState.errors.type?.message}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Duration *</label>
                <Input {...form.register('duration')} placeholder="3 months" error={form.formState.errors.duration?.message} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Stipend</label>
                <Input {...form.register('stipend')} placeholder="$2,000/month" error={form.formState.errors.stipend?.message} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Application URL</label>
                <Input {...form.register('applicationUrl')} placeholder="https://example.com/apply" error={form.formState.errors.applicationUrl?.message} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Deadline</label>
                <Input type="date" {...form.register('deadline')} error={form.formState.errors.deadline?.message} />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isPublished"
                  {...form.register('isPublished')}
                  className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                />
                <label htmlFor="isPublished" className="text-sm text-gray-700">Publish immediately</label>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4 lg:col-span-1">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Description *</label>
                <Textarea
                  {...form.register('description')}
                  rows={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  placeholder="Describe the internship role, responsibilities, and what the intern will learn..."
                  error={form.formState.errors.description?.message}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">Requirements *</label>
                  <Button type="button" variant="outline" size="sm" onClick={addRequirement}>
                    <PlusIcon className="h-3.5 w-3.5 mr-1" />
                    Add
                  </Button>
                </div>
                <div className="space-y-2">
                  {requirements.map((value, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        {...form.register(`requirements.${index}`)}
                        value={value}
                        onChange={(e) => form.setValue(`requirements.${index}`, e.target.value)}
                        placeholder={`Requirement ${index + 1}`}
                        className="flex-1"
                        error={form.formState.errors.requirements?.[index]?.message}
                      />
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeRequirement(index)} className="text-red-600 hover:text-red-700">
                        <TrashIcon className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                {form.formState.errors.requirements && <p className="mt-1 text-sm text-red-600">{form.formState.errors.requirements.message}</p>}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Internship'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}