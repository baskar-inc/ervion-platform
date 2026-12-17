'use client'

import { useState, useEffect } from 'react'
import { LineChart, BarChart, AreaChart, MetricCard } from '@/components/ui/Chart'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { DownloadIcon, CalendarIcon, RefreshCwIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils/cn'

interface AnalyticsData {
  enrollmentTrends: Array<{ date: string; enrollments: number; completions: number }>
  applicationFunnel: Array<{ status: string; label: string; count: number }>
  topStudents: Array<{ id: string; name: string; email: string; count: number; avatarUrl?: string | null }>
  topCourses: Array<{ id: string; name: string; email: string; count: number }>
  topInternships: Array<{ id: string; name: string; email: string; count: number }>
}

const DATE_RANGE_PRESETS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: 'custom', label: 'Custom range' },
]

const GRANULARITY_OPTIONS = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
]

const CHART_TABS = [
  { value: 'enrollments', label: 'Enrollments' },
  { value: 'applications', label: 'Applications' },
  { value: 'certificates', label: 'Certificates' },
  { value: 'revenue', label: 'Revenue' },
]

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dateRange, setDateRange] = useState('30')
  const [customDateFrom, setCustomDateFrom] = useState('')
  const [customDateTo, setCustomDateTo] = useState('')
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>('day')
  const [activeTab, setActiveTab] = useState('enrollments')

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const days = dateRange === 'custom' ? 30 : parseInt(dateRange)
      const params = new URLSearchParams({
        days: days.toString(),
        granularity,
      })
      if (customDateFrom) params.set('dateFrom', customDateFrom)
      if (customDateTo) params.set('dateTo', customDateTo)

      const res = await fetch(`/api/admin/analytics?${params.toString()}`)
      if (res.ok) {
        const result = await res.json()
        setData(result)
      } else {
        throw new Error('Failed to fetch analytics')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [dateRange, granularity, customDateFrom, customDateTo])

  const handleDateRangeChange = (value: string) => {
    setDateRange(value)
    if (value !== 'custom') {
      setCustomDateFrom('')
      setCustomDateTo('')
    }
  }

  const handleCustomDateChange = () => {
    if (customDateFrom && customDateTo) {
      fetchData()
    }
  }

  const getChartData = () => {
    if (!data) return []

    switch (activeTab) {
      case 'enrollments':
        return data.enrollmentTrends.map(d => ({
          date: d.date,
          enrollments: d.enrollments,
          completions: d.completions,
        }))
      case 'applications':
        return data.applicationFunnel.map(d => ({
          label: d.label,
          count: d.count,
        }))
      case 'certificates':
        // Mock certificate data - would come from API in real implementation
        return data.enrollmentTrends.slice(0, 10).map((d, i) => ({
          date: d.date,
          issued: Math.floor(Math.random() * 20) + 5,
          verified: Math.floor(Math.random() * 10) + 2,
        }))
      case 'revenue':
        // Placeholder for revenue data
        return data.enrollmentTrends.map(d => ({
          date: d.date,
          revenue: Math.floor(Math.random() * 5000) + 1000,
        }))
      default:
        return []
    }
  }

  const getChartConfig = () => {
    switch (activeTab) {
      case 'enrollments':
        return {
          xKey: 'date',
          yKeys: ['enrollments', 'completions'],
          yLabels: { enrollments: 'New Enrollments', completions: 'Course Completions' },
          title: 'Enrollment Trends',
          chartType: 'line' as const,
        }
      case 'applications':
        return {
          xKey: 'label',
          yKeys: ['count'],
          yLabels: { count: 'Applications' },
          title: 'Application Funnel',
          chartType: 'bar' as const,
          layout: 'horizontal' as const,
        }
      case 'certificates':
        return {
          xKey: 'date',
          yKeys: ['issued', 'verified'],
          yLabels: { issued: 'Certificates Issued', verified: 'Certificates Verified' },
          title: 'Certificate Activity',
          chartType: 'area' as const,
        }
      case 'revenue':
        return {
          xKey: 'date',
          yKeys: ['revenue'],
          yLabels: { revenue: 'Revenue ($)' },
          title: 'Revenue Overview',
          chartType: 'line' as const,
        }
      default:
        return { xKey: '', yKeys: [], title: '', chartType: 'line' as const }
    }
  }

  const ChartComponents: Record<string, React.ComponentType<any>> = {
    line: LineChart,
    bar: BarChart,
    area: AreaChart,
  }

  const chartConfig = getChartConfig()
  const chartData = getChartData()
  const ChartComponent = ChartComponents[chartConfig.chartType || 'line']

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-4">
              <a href="/admin" className="text-xl font-bold text-gray-900">ERVION Admin</a>
              <span className="text-gray-300">/</span>
              <span className="text-gray-600">Analytics</span>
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
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900">Detailed Analytics</h1>
            <p className="text-gray-600 mt-1">Deep dive into platform performance metrics</p>
          </div>

          {/* Controls */}
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
                <div className="flex flex-wrap gap-4">
                  <Select
                    label="Date Range"
                    value={dateRange}
                    onChange={(e) => handleDateRangeChange(e.target.value)}
                    options={DATE_RANGE_PRESETS}
                    className="w-48"
                  />
                  {dateRange === 'custom' && (
                    <>
                      <Input
                        label="From"
                        type="date"
                        value={customDateFrom}
                        onChange={(e) => setCustomDateFrom(e.target.value)}
                        className="w-40"
                      />
                      <Input
                        label="To"
                        type="date"
                        value={customDateTo}
                        onChange={(e) => setCustomDateTo(e.target.value)}
                        className="w-40"
                      />
                      <Button variant="outline" size="sm" onClick={handleCustomDateChange}>
                        Apply
                      </Button>
                    </>
                  )}
                  <Select
                    label="Granularity"
                    value={granularity}
                    onChange={(e) => setGranularity(e.target.value as 'day' | 'week' | 'month')}
                    options={GRANULARITY_OPTIONS}
                    className="w-40"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={fetchData} loading={loading}>
                    <RefreshCwIcon className="h-4 w-4" />
                    Refresh
                  </Button>
                  <Button variant="outline">
                    <DownloadIcon className="h-4 w-4 mr-1" />
                    Export Report
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Chart Tabs */}
          <Card className="mb-6">
            <CardContent className="p-0">
              <div className="border-b border-gray-200">
                <nav className="flex gap-1 p-1" role="tablist">
                  {CHART_TABS.map((tab) => (
                    <button
                      key={tab.value}
                      role="tab"
                      aria-selected={activeTab === tab.value}
                      onClick={() => setActiveTab(tab.value)}
                      className={cn(
                        'px-4 py-2 text-sm font-medium rounded-lg transition-colors',
                        activeTab === tab.value
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </nav>
              </div>
              <div className="p-6">
                {loading ? (
                  <div className="h-80 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent" />
                  </div>
                ) : error ? (
                  <div className="text-center py-12 text-red-600">
                    <p className="font-medium">Failed to load chart</p>
                    <p className="text-sm mt-1">{error}</p>
                    <Button variant="outline" size="sm" className="mt-4" onClick={fetchData}>
                      Retry
                    </Button>
                  </div>
                ) : chartData.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <p>No data available for this period</p>
                  </div>
                ) : (
                  <ChartComponent
                    data={chartData}
                    xKey={chartConfig.xKey}
                    yKeys={chartConfig.yKeys}
                    yLabels={chartConfig.yLabels}
                    title={chartConfig.title}
                    height={400}
                    showExport
                    colors={['#4F46E5', '#16A34A', '#CA8A04', '#DC2626', '#0284C7', '#9333EA']}
                    layout={chartConfig.layout}
                  />
                )}
              </div>
            </CardContent>
          </Card>

          {/* Top Performers Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {data && [
              { title: 'Top Students', data: data.topStudents, key: 'students', hasAvatar: true as const },
              { title: 'Top Courses', data: data.topCourses, key: 'courses', hasAvatar: false as const },
              { title: 'Top Internships', data: data.topInternships, key: 'internships', hasAvatar: false as const },
            ].map(({ title, data: tableData, key, hasAvatar }) => (
              <Card key={key}>
                <CardHeader>
                  <CardTitle>{title}</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Count</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {tableData.slice(0, 10).map((item, index) => (
                          <tr key={item.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                {hasAvatar && (item as { avatarUrl?: string }).avatarUrl ? (
                                  <img src={(item as { avatarUrl?: string }).avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                                ) : (
                                  <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center">
                                    <span className="text-sm font-medium text-gray-500">
                                      {item.name.charAt(0).toUpperCase()}
                                    </span>
                                  </div>
                                )}
                                <div>
                                  <p className="font-medium text-gray-900">{item.name}</p>
                                  {item.email && <p className="text-sm text-gray-500">{item.email}</p>}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">
                              {item.count.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                        {tableData.length === 0 && (
                          <tr>
                            <td colSpan={2} className="px-6 py-12 text-center text-gray-500">
                              No data available
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

// Need to import Input
import { Input } from '@/components/ui/Input'