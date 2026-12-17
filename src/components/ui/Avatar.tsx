'use client'

import { HTMLAttributes, forwardRef, useState } from 'react'
import { cn } from '@/lib/utils/cn'

export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  src?: string | null
  alt?: string
  fallback?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  shape?: 'circle' | 'square'
}

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, src, alt, fallback, size = 'md', shape = 'circle', ...props }, ref) => {
    const sizes = {
      xs: 'w-6 h-6 text-xs',
      sm: 'w-8 h-8 text-sm',
      md: 'w-10 h-10 text-base',
      lg: 'w-12 h-12 text-lg',
      xl: 'w-16 h-16 text-xl',
    }
    
    const shapes = {
      circle: 'rounded-full',
      square: 'rounded-lg',
    }
    
    const getInitials = (name: string) => {
      return name
        .split(' ')
        .map(part => part[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    }
    
    const [imageError, setImageError] = useState(false)
    
    if (src && !imageError) {
      return (
        <div
          ref={ref}
          className={cn('relative inline-flex shrink-0 overflow-hidden bg-gray-100', sizes[size], shapes[shape], className)}
          {...props}
        >
          <img
            src={src}
            alt={alt || ''}
            onError={() => setImageError(true)}
            className="aspect-square h-full w-full object-cover"
          />
        </div>
      )
    }
    
    return (
      <div
        ref={ref}
        className={cn('inline-flex items-center justify-center font-medium bg-indigo-100 text-indigo-700', sizes[size], shapes[shape], className)}
        {...props}
      >
        {fallback || '?'}
      </div>
    )
  }
)
Avatar.displayName = 'Avatar'