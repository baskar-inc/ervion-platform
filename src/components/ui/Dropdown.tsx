'use client'

import { useState, useRef, useEffect, ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'
import { Button } from './Button'

export interface DropdownProps {
  trigger: ReactNode
  content: ReactNode
  align?: 'left' | 'right'
  offset?: number
}

export function Dropdown({ trigger, content, align = 'right', offset = 4 }: DropdownProps) {
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])
  
  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <div ref={triggerRef}>{trigger}</div>
      
      {open && (
        <div
          className={cn(
            'fixed z-50 mt-2 min-w-[160px] rounded-md border border-gray-200 bg-white py-1 shadow-lg',
            'focus:outline-none',
            align === 'right' ? 'right-0' : 'left-0'
          )}
          style={{ '--dropdown-offset': `${offset}px` } as React.CSSProperties}
          role="menu"
        >
          {content}
        </div>
      )}
    </div>
  )
}

export interface DropdownItemProps {
  onClick?: () => void
  disabled?: boolean
  className?: string
  children: ReactNode
  destructive?: boolean
}

export function DropdownItem({ onClick, disabled, className, children, destructive = false }: DropdownItemProps) {
  return (
    <button
      onClick={() => !disabled && onClick?.()}
      disabled={disabled}
      className={cn(
        'w-full flex items-center px-3 py-2 text-sm',
        'hover:bg-gray-100 focus:outline-none focus:bg-gray-100',
        'disabled:opacity-50 disabled:pointer-events-none',
        destructive ? 'text-red-600' : 'text-gray-700',
        className
      )}
      role="menuitem"
    >
      {children}
    </button>
  )
}

export function DropdownSeparator() {
  return <hr className="my-1 border-gray-200" role="separator" />
}

export function DropdownLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('px-3 py-2 text-xs font-medium text-gray-500 uppercase', className)}>
      {children}
    </div>
  )
}