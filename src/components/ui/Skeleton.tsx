import { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils/cn'

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rectangular'
  width?: string | number
  height?: string | number
}

export function Skeleton({ className, variant = 'text', width, height, ...props }: SkeletonProps) {
  const variants = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  }
  
  return (
    <div
      className={cn(
        'animate-pulse bg-gray-200',
        variants[variant],
        className
      )}
      style={{ width, height }}
      {...props}
    />
  )
}

export function CourseCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
      <Skeleton variant="rectangular" className="aspect-video w-full" />
      <div className="p-5 space-y-3">
        <Skeleton variant="text" width="60%" />
        <Skeleton variant="text" width="40%" />
        <Skeleton variant="text" width="80%" />
        <div className="flex items-center gap-4 pt-2">
          <Skeleton variant="circular" width="24" height="24" />
          <Skeleton variant="text" width="60" />
        </div>
        <Skeleton variant="rectangular" className="h-10 w-full mt-4" />
      </div>
    </div>
  )
}

export function CourseDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <Skeleton variant="rectangular" className="aspect-video w-full rounded-xl" />
          <div className="space-y-3">
            <Skeleton variant="text" width="50%" />
            <Skeleton variant="text" width="30%" />
            <Skeleton variant="text" width="80%" height="60" />
          </div>
          <div className="border-t pt-6 space-y-4">
            <Skeleton variant="text" width="25%" />
            <div className="space-y-3">
              <Skeleton variant="rectangular" height="50" />
              <Skeleton variant="rectangular" height="50" />
              <Skeleton variant="rectangular" height="50" />
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton variant="rectangular" className="h-64 rounded-xl border border-gray-200" />
          <Skeleton variant="rectangular" className="h-32 rounded-xl border border-gray-200" />
        </div>
      </div>
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-6">
        <Skeleton variant="rectangular" className="h-40 rounded-xl border border-gray-200 p-6" />
        <Skeleton variant="rectangular" className="h-40 rounded-xl border border-gray-200 p-6" />
        <Skeleton variant="rectangular" className="h-40 rounded-xl border-gray-200 p-6" />
      </div>
      <Skeleton variant="text" width="25%" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton variant="rectangular" className="h-32 rounded-xl border border-gray-200" />
        <Skeleton variant="rectangular" className="h-32 rounded-xl border border-gray-200" />
      </div>
    </div>
  )
}

export function AssessmentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton variant="text" width="40%" />
        <Skeleton variant="rectangular" width="120" height="40" />
      </div>
      <Skeleton variant="rectangular" className="h-32 rounded-xl border border-gray-200 p-6" />
      <div className="space-y-4">
        <Skeleton variant="rectangular" className="h-24 rounded-lg border border-gray-200 p-4" />
        <Skeleton variant="rectangular" className="h-24 rounded-lg border border-gray-200 p-4" />
        <Skeleton variant="rectangular" className="h-24 rounded-lg border border-gray-200 p-4" />
      </div>
    </div>
  )
}

export function InternshipCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
      <Skeleton variant="rectangular" className="aspect-video w-full" />
      <div className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Skeleton variant="circular" width="24" height="24" />
          <Skeleton variant="text" width="80" />
        </div>
        <Skeleton variant="text" width="70%" />
        <Skeleton variant="text" width="50%" />
        <div className="flex flex-wrap gap-2">
          <Skeleton variant="rectangular" width="70" height="24" />
          <Skeleton variant="rectangular" width="70" height="24" />
          <Skeleton variant="rectangular" width="70" height="24" />
        </div>
        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <Skeleton variant="text" width="80" />
          <Skeleton variant="rectangular" width="80" height="36" />
        </div>
      </div>
    </div>
  )
}

export function InternshipDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl overflow-hidden bg-white shadow-sm border border-gray-200 p-8">
        <div className="flex items-start gap-6">
          <Skeleton variant="rectangular" width="96" height="96" className="rounded-xl" />
          <div className="flex-1 space-y-3">
            <Skeleton variant="text" width="40%" />
            <Skeleton variant="text" width="60%" />
            <Skeleton variant="text" width="30%" />
          </div>
        </div>
      </div>
      <div className="grid lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-6">
          <Skeleton variant="rectangular" className="h-64 rounded-xl border border-gray-200" />
          <Skeleton variant="rectangular" className="h-64 rounded-xl border border-gray-200" />
          <Skeleton variant="rectangular" className="h-64 rounded-xl border border-gray-200" />
        </div>
        <div className="lg:col-span-1">
          <Skeleton variant="rectangular" className="h-96 rounded-xl border border-gray-200" />
        </div>
      </div>
    </div>
  )
}