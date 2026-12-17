'use client'

import { useState } from 'react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { BookOpenIcon, BriefcaseIcon, PlusIcon } from '@/components/ui/icons'
import Link from 'next/link'

export default function AdminContentPage() {
  const [activeTab, setActiveTab] = useState('courses')

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-4">
              <a href="/admin" className="text-xl font-bold text-gray-900">ERVION Admin</a>
              <span className="text-gray-300">/</span>
              <span className="text-gray-600">Content Management</span>
            </div>
            <a href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900 font-medium">
              View Site
            </a>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Content Management</h1>
              <p className="text-gray-600 mt-1">Manage courses and internships</p>
            </div>
          </div>

          {/* Tab Navigation */}
          <Tabs defaultValue="courses" onChange={setActiveTab} className="mb-6">
            <TabsList variant="pills" className="bg-white p-1 rounded-lg border border-gray-200 w-fit">
              <TabsTrigger value="courses">
                <BookOpenIcon className="h-4 w-4 mr-2" />
                Courses
              </TabsTrigger>
              <TabsTrigger value="internships">
                <BriefcaseIcon className="h-4 w-4 mr-2" />
                Internships
              </TabsTrigger>
            </TabsList>

            <TabsContent value="courses">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Courses</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-gray-600 mb-4">Manage course content, sections, lessons, and publishing status.</p>
                    <Link href="/admin/content/courses">
                      <Button>
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Manage Courses
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Create New Course</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-gray-600 mb-4">Start building a new course from scratch.</p>
                    <Link href="/admin/content/courses/new">
                      <Button variant="primary">
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Create Course
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="internships">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Internships</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-gray-600 mb-4">Manage internship listings, applications, and reviews.</p>
                    <Link href="/admin/internships">
                      <Button>
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Manage Internships
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Create New Internship</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-gray-600 mb-4">Post a new internship opportunity.</p>
                    <Link href="/admin/internships">
                      <Button variant="primary">
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Create Internship
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  )
}