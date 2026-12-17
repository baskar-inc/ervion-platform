'use client'

import { forwardRef, useState, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils/cn'

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'indeterminate'> {
  indeterminate?: boolean
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, indeterminate, checked, ...inputProps }, ref) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [isIndeterminate, setIsIndeterminate] = useState(indeterminate ?? false)

    useEffect(() => {
      setIsIndeterminate(indeterminate ?? false)
    }, [indeterminate])

    useEffect(() => {
      if (inputRef.current) {
        inputRef.current.indeterminate = isIndeterminate
      }
    }, [isIndeterminate])

    // Forward the ref to the input element
    useEffect(() => {
      if (ref && typeof ref === 'object' && 'current' in ref) {
        ref.current = inputRef.current
      } else if (typeof ref === 'function') {
        ref(inputRef.current)
      }
    }, [ref, inputRef.current])

    // Explicitly remove indeterminate from inputProps to avoid passing it as an attribute
    const { indeterminate: _, ...restProps } = inputProps as { indeterminate?: boolean } & typeof inputProps

    return (
      <div className="relative inline-flex items-center">
        <input
          type="checkbox"
          ref={inputRef}
          checked={checked}
          className={cn(
            'h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2',
            'transition-colors duration-200',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            className
          )}
          {...restProps}
        />
      </div>
    )
  }
)

Checkbox.displayName = 'Checkbox'