import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/modules/auth/utils/requireAdmin'

export default async function NewCoursePage() {
  await requireAdmin()

  // Get first category as default
  const firstCategory = await prisma.category.findFirst({
    orderBy: { sortOrder: 'asc' },
  })

  // Create a new draft course and redirect to editor
  const course = await prisma.course.create({
    data: {
      title: 'Untitled Course',
      slug: `untitled-course-${Date.now()}`,
      description: '',
      categoryId: firstCategory?.id || '',
      level: 'BEGINNER',
      isPublished: false,
    },
  })

  redirect(`/admin/content/courses/${course.id}`)
}