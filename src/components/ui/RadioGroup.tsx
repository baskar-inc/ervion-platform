'use client'

import { createContext, useContext, useState, ReactNode, forwardRef } from 'react'
import { cn } from '@/lib/utils/cn'

interface RadioGroupContextValue {
  value: string
  onValueChange: (value: string) => void
  name: string
}

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null)

function useRadioGroupContext() {
  const context = useContext(RadioGroupContext)
  if (!context) {
    throw new Error('RadioGroup components must be used within RadioGroup')
  }
  return context
}

interface RadioGroupProps {
  value: string
  onValueChange: (value: string) => void
  children: ReactNode
  className?: string
  name?: string
}

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  ({ value, onValueChange, children, className, name = `radio-group-${Math.random().toString(36).slice(2, 9)}` }, ref) => {
    return (
      <RadioGroupContext.Provider value={{ value, onValueChange, name }}>
        <div ref={ref} className={cn('space-y-2', className)} role="radiogroup">
          {children}
        </div>
      </RadioGroupContext.Provider>
    )
  }
)
RadioGroup.displayName = 'RadioGroup'

interface RadioGroupItemProps {
  value: string
  className?: string
  disabled?: boolean
  children?: ReactNode
}

export const RadioGroupItem = forwardRef<HTMLLabelElement, RadioGroupItemProps>(
  ({ value, className, disabled, children }, ref) => {
    const { value: groupValue, onValueChange, name } = useRadioGroupContext()
    const checked = groupValue === value
    const id = `${name}-${value}`
    
    return (
      <label
        ref={ref}
        className={cn(
          'flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors',
          'hover:border-indigo-300 hover:bg-gray-50',
          'focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-2',
          checked ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200',
          disabled && 'opacity-50 cursor-not-allowed',
          className
        )}
      >
        <input
          type="radio"
          name={name}
          value={value}
          checked={checked}
          onChange={() => !disabled && onValueChange(value)}
          disabled={disabled}
          className="sr-only"
          id={id}
        />
        <span className={cn(
          'relative flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors',
          checked ? 'border-indigo-500 bg-indigo-500' : 'border-gray-300'
        )}>
          {checked && (
            <span className="w-2.5 h-2.5 rounded-full bg-white" />
          )}
        </span>
        {children && (
          <span className={cn('text-gray-900', disabled && 'text-gray-500')}>
            {children}
          </span>
        )}
      </label>
    )
  }
)
RadioGroupItem.displayName = 'RadioGroupItem'