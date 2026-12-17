'use client'

import { useMemo } from 'react'
import {
  LineChart as RechartsLineChart,
  Line,
  BarChart as RechartsBarChart,
  Bar,
  AreaChart as RechartsAreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { cn } from '@/lib/utils/cn'
import { Skeleton } from './Skeleton'
import { AlertCircleIcon, DownloadIcon } from './icons'
import { Button } from './Button'
import { Dropdown, DropdownItem } from './Dropdown'

// ERVION Color Palette
export const CHART_COLORS = {
  primary: '#4F46E5',    // indigo-600
  success: '#16A34A',    // green-600
  danger: '#DC2626',     // red-600
  warning: '#CA8A04',    // yellow-600
  info: '#0284C7',       // sky-600
  purple: '#9333EA',     // purple-600
  pink: '#DB2777',       // pink-600
  orange: '#EA580C',     // orange-600
  teal: '#0D9488',       // teal-600
  gray: '#4B5563',       // gray-600
}

export const CHART_COLOR_PALETTES = {
  default: [
    CHART_COLORS.primary,
    CHART_COLORS.success,
    CHART_COLORS.danger,
    CHART_COLORS.warning,
    CHART_COLORS.info,
    CHART_COLORS.purple,
    CHART_COLORS.pink,
    CHART_COLORS.orange,
    CHART_COLORS.teal,
    CHART_COLORS.gray,
  ],
  enrollment: [CHART_COLORS.primary, CHART_COLORS.success, CHART_COLORS.info],
  application: [CHART_COLORS.warning, CHART_COLORS.danger, CHART_COLORS.success, CHART_COLORS.purple],
  certificate: [CHART_COLORS.success, CHART_COLORS.primary, CHART_COLORS.teal],
  revenue: [CHART_COLORS.success, CHART_COLORS.info, CHART_COLORS.purple],
}

interface ChartProps {
  data: Record<string, unknown>[]
  height?: number
  className?: string
  loading?: boolean
  error?: string
  colors?: string[]
  responsive?: boolean
}

interface AxisChartProps extends ChartProps {
  xKey: string
  yKeys: string[]
  yLabels?: Record<string, string>
  xLabel?: string
  yLabel?: string
  showLegend?: boolean
  showGrid?: boolean
  showTooltip?: boolean
  tooltipFormatter?: (value: number, name: string) => [string, string]
}

export interface DashboardMetrics {
  totalStudents: number
  totalCourses: number
  totalInternships: number
  totalApplications: number
  trends: {
    students: number
    courses: number
    internships: number
    applications: number
  }
}

function ChartWrapper({
  children,
  loading,
  error,
  height = 300,
  className,
  responsive = true,
}: {
  children: React.ReactNode
  loading?: boolean
  error?: string
  height?: number
  className?: string
  responsive?: boolean
}) {
  if (loading) {
    return (
      <div className={cn('relative', className)} style={{ height }}>
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg border border-gray-200">
          <div className="flex flex-col items-center gap-4">
            <Skeleton variant="circular" width={48} height={48} />
            <Skeleton variant="text" width="120" />
          </div>
        </div>
        <Skeleton variant="rectangular" className="absolute inset-0" />
      </div>
    )
  }

  if (error) {
    return (
      <div className={cn('relative flex items-center justify-center', className)} style={{ height }}>
        <div className="text-center p-6 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircleIcon className="h-12 w-12 text-red-400 mx-auto mb-3" />
          <p className="text-red-700 font-medium">Failed to load chart</p>
          <p className="text-sm text-red-500 mt-1">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('relative', className)} style={{ height }}>
      {responsive ? (
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      ) : (
        <div style={{ width: '100%', height: '100%' }}>{children}</div>
      )}
    </div>
  )
}

function ChartHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

function ExportButton({ chartRef, filename = 'chart' }: { chartRef: React.RefObject<SVGSVGElement>; filename?: string }) {
  const handleExport = () => {
    if (chartRef.current) {
      const svg = chartRef.current
      const serializer = new XMLSerializer()
      const svgString = serializer.serializeToString(svg)
      const blob = new Blob([svgString], { type: 'image/svg+xml' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${filename}.svg`
      link.click()
      URL.revokeObjectURL(url)
    }
  }

  return (
    <Dropdown
      trigger={
        <Button variant="ghost" size="icon" aria-label="Export chart">
          <DownloadIcon className="h-4 w-4" />
        </Button>
      }
      content={
        <>
          <DropdownItem onClick={handleExport}>
            <DownloadIcon className="h-4 w-4 mr-2" />
            Download SVG
          </DropdownItem>
        </>
      }
      align="right"
    />
  )
}

// Line Chart Component
export interface LineChartProps extends AxisChartProps {
  title?: string
  subtitle?: string
  showDots?: boolean
  strokeWidth?: number
  curveType?: 'linear' | 'monotone' | 'natural' | 'step' | 'stepBefore' | 'stepAfter'
  fillOpacity?: number
  showExport?: boolean
}

export function LineChart({
  data,
  xKey,
  yKeys,
  yLabels,
  xLabel,
  yLabel,
  title,
  subtitle,
  height = 300,
  className,
  loading,
  error,
  colors = CHART_COLOR_PALETTES.default,
  responsive = true,
  showLegend = true,
  showGrid = true,
  showTooltip = true,
  tooltipFormatter,
  showDots = false,
  strokeWidth = 2,
  curveType = 'monotone',
  fillOpacity = 0.1,
  showExport = false,
}: LineChartProps) {
  const chartRef = useMemo(() => ({ current: null as SVGSVGElement | null }), [])

  const lines = yKeys.map((key, index) => (
    <Line
      key={key}
      type="monotone"
      dataKey={key}
      stroke={colors[index % colors.length]}
      strokeWidth={strokeWidth}
      dot={showDots}
      activeDot={{ r: 6, strokeWidth: 2 }}
      fill={colors[index % colors.length]}
      fillOpacity={fillOpacity}
      connectNulls={true}
      isAnimationActive={!loading}
    />
  ))

  const customTooltip = showTooltip ? (
    <Tooltip
      contentStyle={{
        backgroundColor: 'white',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
        padding: '12px',
      }}
      labelStyle={{ color: '#374151', fontWeight: 600 }}
      itemStyle={{ padding: '4px 0' }}
      formatter={(value: any, name: any) => {
        if (tooltipFormatter) return tooltipFormatter(value, name)
        if (value === undefined || value === null) return ['', '']
        const label = name ? (yLabels?.[name] || name) : ''
        return [Number(value).toLocaleString(), label]
      }}
      labelFormatter={(label) => label}
    />
  ) : null

  return (
    <div className={cn('bg-white rounded-xl border border-gray-200 p-6', className)}>
      {(title || showExport) && (
        <ChartHeader
          title={title || ''}
          subtitle={subtitle}
          action={showExport ? <ExportButton chartRef={chartRef} filename={title?.toLowerCase().replace(/\s+/g, '-') || 'line-chart'} /> : undefined}
        />
      )}
      <ChartWrapper loading={loading} error={error} height={height} responsive={responsive}>
        <RechartsLineChart
          ref={chartRef as React.RefObject<SVGSVGElement>}
          data={data}
          margin={{ top: 10, right: showLegend ? 30 : 10, left: 0, bottom: 0 }}
        >
          {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />}
          <XAxis
            dataKey={xKey}
            tick={{ fontSize: 12, fill: '#6b7280' }}
            axisLine={{ stroke: '#e5e7eb' }}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#6b7280' }}
            axisLine={false}
            tickLine={false}
          />
          {customTooltip}
          {showLegend && <Legend wrapperStyle={{ paddingTop: 20 }} />}
          {lines}
        </RechartsLineChart>
      </ChartWrapper>
    </div>
  )
}

// Bar Chart Component
export interface BarChartProps extends AxisChartProps {
  title?: string
  subtitle?: string
  layout?: 'vertical' | 'horizontal'
  barSize?: number
  radius?: number | [number, number, number, number]
  showExport?: boolean
  stacked?: boolean
}

export function BarChart({
  data,
  xKey,
  yKeys,
  yLabels,
  xLabel,
  yLabel,
  title,
  subtitle,
  height = 300,
  className,
  loading,
  error,
  colors = CHART_COLOR_PALETTES.default,
  responsive = true,
  showLegend = true,
  showGrid = true,
  showTooltip = true,
  tooltipFormatter,
  layout = 'vertical',
  barSize = 40,
  radius = 4,
  showExport = false,
  stacked = false,
}: BarChartProps) {
  const chartRef = useMemo(() => ({ current: null as SVGSVGElement | null }), [])

  const bars = yKeys.map((key, index) => (
    <Bar
      key={key}
      dataKey={key}
      fill={colors[index % colors.length]}
      radius={radius}
      maxBarSize={barSize}
      stackId={stacked ? 'a' : undefined}
      isAnimationActive={!loading}
    />
  ))

  const customTooltip = showTooltip ? (
    <Tooltip
      contentStyle={{
        backgroundColor: 'white',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
        padding: '12px',
      }}
      labelStyle={{ color: '#374151', fontWeight: 600 }}
      itemStyle={{ padding: '4px 0' }}
      formatter={(value: any, name: any) => {
        if (tooltipFormatter) return tooltipFormatter(value, name)
        if (value === undefined || value === null) return ['', '']
        const label = name ? (yLabels?.[name] || name) : ''
        return [Number(value).toLocaleString(), label]
      }}
      labelFormatter={(label) => label}
    />
  ) : null

  const chartContent = layout === 'vertical' ? (
    <>
      {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />}
      <XAxis
        dataKey={xKey}
        type="category"
        tick={{ fontSize: 12, fill: '#6b7280' }}
        axisLine={{ stroke: '#e5e7eb' }}
        tickLine={false}
      />
      <YAxis
        tick={{ fontSize: 12, fill: '#6b7280' }}
        axisLine={false}
        tickLine={false}
      />
      {customTooltip}
      {showLegend && <Legend wrapperStyle={{ paddingTop: 20 }} />}
      {bars}
    </>
  ) : (
    <>
      {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />}
      <XAxis
        type="number"
        tick={{ fontSize: 12, fill: '#6b7280' }}
        axisLine={false}
        tickLine={false}
      />
      <YAxis
        dataKey={xKey}
        type="category"
        tick={{ fontSize: 12, fill: '#6b7280' }}
        axisLine={{ stroke: '#e5e7eb' }}
        tickLine={false}
        width={100}
      />
      {customTooltip}
      {showLegend && <Legend wrapperStyle={{ paddingTop: 20 }} />}
      {bars}
    </>
  )

  return (
    <div className={cn('bg-white rounded-xl border border-gray-200 p-6', className)}>
      {(title || showExport) && (
        <ChartHeader
          title={title || ''}
          subtitle={subtitle}
          action={showExport ? <ExportButton chartRef={chartRef} filename={title?.toLowerCase().replace(/\s+/g, '-') || 'bar-chart'} /> : undefined}
        />
      )}
      <ChartWrapper loading={loading} error={error} height={height} responsive={responsive}>
        <RechartsBarChart
          ref={chartRef as React.RefObject<SVGSVGElement>}
          data={data}
          layout={layout}
          margin={{ top: 10, right: showLegend ? 30 : 10, left: layout === 'horizontal' ? 120 : 0, bottom: layout === 'vertical' ? 0 : 0 }}
        >
          {chartContent}
        </RechartsBarChart>
      </ChartWrapper>
    </div>
  )
}

// Area Chart Component
export interface AreaChartProps extends AxisChartProps {
  title?: string
  subtitle?: string
  curveType?: 'linear' | 'monotone' | 'natural' | 'step' | 'stepBefore' | 'stepAfter'
  fillOpacity?: number
  showExport?: boolean
  stacked?: boolean
}

export function AreaChart({
  data,
  xKey,
  yKeys,
  yLabels,
  xLabel,
  yLabel,
  title,
  subtitle,
  height = 300,
  className,
  loading,
  error,
  colors = CHART_COLOR_PALETTES.default,
  responsive = true,
  showLegend = true,
  showGrid = true,
  showTooltip = true,
  tooltipFormatter,
  curveType = 'monotone',
  fillOpacity = 0.3,
  showExport = false,
  stacked = false,
}: AreaChartProps) {
  const chartRef = useMemo(() => ({ current: null as SVGSVGElement | null }), [])

  const areas = yKeys.map((key, index) => (
    <Area
      key={key}
      type={curveType}
      dataKey={key}
      stroke={colors[index % colors.length]}
      fill={colors[index % colors.length]}
      fillOpacity={fillOpacity}
      stackId={stacked ? 'a' : undefined}
      connectNulls={true}
      isAnimationActive={!loading}
    />
  ))

  const customTooltip = showTooltip ? (
    <Tooltip
      contentStyle={{
        backgroundColor: 'white',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
        padding: '12px',
      }}
      labelStyle={{ color: '#374151', fontWeight: 600 }}
      itemStyle={{ padding: '4px 0' }}
      formatter={(value: any, name: any) => {
        if (tooltipFormatter) return tooltipFormatter(value, name)
        if (value === undefined || value === null) return ['', '']
        const label = name ? (yLabels?.[name] || name) : ''
        return [Number(value).toLocaleString(), label]
      }}
      labelFormatter={(label) => label}
    />
  ) : null

  return (
    <div className={cn('bg-white rounded-xl border border-gray-200 p-6', className)}>
      {(title || showExport) && (
        <ChartHeader
          title={title || ''}
          subtitle={subtitle}
          action={showExport ? <ExportButton chartRef={chartRef} filename={title?.toLowerCase().replace(/\s+/g, '-') || 'area-chart'} /> : undefined}
        />
      )}
      <ChartWrapper loading={loading} error={error} height={height} responsive={responsive}>
        <RechartsAreaChart
          ref={chartRef as React.RefObject<SVGSVGElement>}
          data={data}
          margin={{ top: 10, right: showLegend ? 30 : 10, left: 0, bottom: 0 }}
        >
          {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />}
          <XAxis
            dataKey={xKey}
            tick={{ fontSize: 12, fill: '#6b7280' }}
            axisLine={{ stroke: '#e5e7eb' }}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#6b7280' }}
            axisLine={false}
            tickLine={false}
          />
          {customTooltip}
          {showLegend && <Legend wrapperStyle={{ paddingTop: 20 }} />}
          {areas}
        </RechartsAreaChart>
      </ChartWrapper>
    </div>
  )
}

// Metric Card Component for Dashboard
export interface MetricCardProps {
  label: string
  value: string | number
  trend?: {
    value: number
    label?: string
    positive?: boolean
  }
  icon?: React.ReactNode
  color?: 'primary' | 'success' | 'danger' | 'warning' | 'info'
  loading?: boolean
}

export function MetricCard({
  label,
  value,
  trend,
  icon,
  color = 'primary',
  loading = false,
}: MetricCardProps) {
  const colorClasses = {
    primary: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    success: 'bg-green-50 text-green-600 border-green-200',
    danger: 'bg-red-50 text-red-600 border-red-200',
    warning: 'bg-yellow-50 text-yellow-600 border-yellow-200',
    info: 'bg-sky-50 text-sky-600 border-sky-200',
  }

  const iconBgClasses = {
    primary: 'bg-indigo-100 text-indigo-600',
    success: 'bg-green-100 text-green-600',
    danger: 'bg-red-100 text-red-600',
    warning: 'bg-yellow-100 text-yellow-600',
    info: 'bg-sky-100 text-sky-600',
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-3">
            <Skeleton variant="text" width="60%" />
            <Skeleton variant="text" width="100%" className="h-8" />
          </div>
          <Skeleton variant="circular" width={48} height={48} className="bg-gray-100" />
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="text-3xl font-bold text-gray-900 tabular-nums">{value}</p>
        </div>
        {icon && (
          <div className={cn('p-3 rounded-xl', iconBgClasses[color])}>
            {icon}
          </div>
        )}
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-1.5">
          <span className={cn('text-sm font-medium', trend.positive ? 'text-green-600' : 'text-red-600')}>
            {trend.positive ? '↑' : '↓'} {Math.abs(trend.value).toFixed(1)}%
          </span>
          {trend.label && (
            <span className="text-sm text-gray-500">{trend.label}</span>
          )}
        </div>
      )}
    </div>
  )
}