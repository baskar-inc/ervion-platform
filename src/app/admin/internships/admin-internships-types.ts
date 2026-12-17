export interface AdminInternship {
  id: string
  title: string
  companyName: string
  companyLogo: string | null
  location: string
  type: 'REMOTE' | 'ONSITE' | 'HYBRID'
  duration: string
  stipend: string | null
  description: string
  requirements: string[]
  applicationUrl: string | null
  deadline: string | null
  isPublished: boolean
  applicationCount: number
  createdAt: string
  updatedAt: string
}

export interface InternshipsResponse {
  internships: AdminInternship[]
  total: number
  page: number
  limit: number
}

export const TYPE_OPTIONS = [
  { value: 'REMOTE', label: 'Remote' },
  { value: 'ONSITE', label: 'On-site' },
  { value: 'HYBRID', label: 'Hybrid' },
] as const

export const typeColors = {
  REMOTE: 'bg-blue-100 text-blue-800',
  ONSITE: 'bg-green-100 text-green-800',
  HYBRID: 'bg-purple-100 text-purple-800',
}

export const typeIcons = {
  REMOTE: 'remote',
  ONSITE: 'onsite',
  HYBRID: 'hybrid',
} as const