'use client'

import { useState } from 'react'
import { LineChart, BarChart, MetricCard, type DashboardMetrics } from '@/components/ui/Chart'
import { UsersIcon, BookOpenIcon, BriefcaseIcon, FileTextIcon, TrendingUpIcon, TrendingDownIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'

interface AdminDashboardClientProps {
  initialMetrics: DashboardMetrics | null
}

export function AdminDashboardClient({ initialMetrics }: AdminDashboardClientProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(initialMetrics)

  // If we have initial metrics, use them; otherwise fetch
  if (!metrics && initialMetrics) {
    setMetrics(initialMetrics)
  }

  const metricCards = metrics ? [
    {
      label: 'Total Students',
      value: metrics.totalStudents.toLocaleString(),
      trend: {
        value: Math.abs(metrics.trends.students),
        positive: metrics.trends.students >= 0,
        label: 'vs last 30 days',
      },
      icon: <UsersIcon className="h-6 w-6" />,
      color: 'primary' as const,
    },
    {
      label: 'Total Courses',
      value: metrics.totalCourses.toLocaleString(),
      trend: {
        value: Math.abs(metrics.trends.courses),
        positive: metrics.trends.courses >= 0,
        label: 'vs last 30 days',
      },
      icon: <BookOpenIcon className="h-6 w-6" />,
      color: 'success' as const,
    },
    {
      label: 'Total Internships',
      value: metrics.totalInternships.toLocaleString(),
      trend: {
        value: Math.abs(metrics.trends.internships),
        positive: metrics.trends.internships >= 0,
        label: 'vs last 30 days',
      },
      icon: <BriefcaseIcon className="h-6 w-6" />,
      color: 'warning' as const,
    },
    {
      label: 'Total Applications',
      value: metrics.totalApplications.toLocaleString(),
      trend: {
        value: Math.abs(metrics.trends.applications),
        positive: metrics.trends.applications >= 0,
        label: 'vs last 30 days',
      },
      icon: <FileTextIcon className="h-6 w-6" />,
      color: 'danger' as const,
    },
  ] : []

  // Generate mock enrollment trend data for last 30 days
  const enrollmentTrendData = metrics ? Array.from({ length: 30 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (29 - i))
    return {
      date: date.toISOString().split('T')[0],
      enrollments: Math.floor(Math.random() * 50) + 10,
      completions: Math.floor(Math.random() * 20) + 5,
    }
  }) : []

  // Generate mock application funnel data
  const totalApps = metrics?.totalApplications ?? 0
  const applicationFunnelData = [
    { status: 'SUBMITTED', count: Math.floor(totalApps * 0.4) || 100, label: 'Submitted' },
    { status: 'UNDER_REVIEW', count: Math.floor(totalApps * 0.25) || 60, label: 'Under Review' },
    { status: 'SHORTLISTED', count: Math.floor(totalApps * 0.15) || 35, label: 'Shortlisted' },
    { status: 'INTERVIEW_SCHEDULED', count: Math.floor(totalApps * 0.1) || 25, label: 'Interview' },
    { status: 'OFFERED', count: Math.floor(totalApps * 0.05) || 12, label: 'Offered' },
    { status: 'REJECTED', count: Math.floor(totalApps * 0.04) || 10, label: 'Rejected' },
    { status: 'WITHDRAWN', count: Math.floor(totalApps * 0.01) || 3, label: 'Withdrawn' },
  ]

  return (
    <div>
      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {metricCards.map((card, index) => (
          <MetricCard key={index} {...card} />
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Enrollment Trends - Line Chart */}
        <LineChart
          data={enrollmentTrendData}
          xKey="date"
          yKeys={['enrollments', 'completions']}
          yLabels={{ enrollments: 'New Enrollments', completions: 'Completions' }}
          title="Enrollment Trends"
          subtitle="Last 30 days"
          height={350}
          colors={['#4F46E5', '#16A34A']}
          showExport
        />

        {/* Application Funnel - Bar Chart */}
        <BarChart
          data={applicationFunnelData}
          xKey="label"
          yKeys={['count']}
          yLabels={{ count: 'Applications' }}
          title="Application Funnel"
          subtitle="Status breakdown"
          height={350}
          layout="horizontal"
          colors={['#CA8A04', '#0284C7', '#9333EA', '#DB2777', '#16A34A', '#DC2626', '#6B7280']}
          showExport
        />
      </div>
    </div>
  )
}