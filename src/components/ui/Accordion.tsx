'use client'

import React, { useState, ReactNode, createContext, useContext } from 'react'
import { cn } from '@/lib/utils/cn'
import { ChevronDownIcon } from './icons'

export interface AccordionProps {
  children: ReactNode
  className?: string
  type?: 'single' | 'multiple'
}

export interface AccordionItemProps {
  value: string
  children: ReactNode
  className?: string
  disabled?: boolean
}

export interface AccordionTriggerProps {
  children: ReactNode
  className?: string
}

export interface AccordionContentProps {
  children: ReactNode
  className?: string
}

export function Accordion({ children, className, type = 'single' }: AccordionProps) {
  const [openValues, setOpenValues] = useState<string[]>([])
  
  const toggle = (value: string) => {
    setOpenValues(prev => {
      if (type === 'single') {
        return prev.includes(value) ? [] : [value]
      }
      return prev.includes(value)
        ? prev.filter(v => v !== value)
        : [...prev, value]
    })
  }
  
  return (
    <div className={cn('w-full', className)}>
      <AccordionContext.Provider value={{ openValues, toggle, type }}>
        {children}
      </AccordionContext.Provider>
    </div>
  )
}

const AccordionContext = createContext<{
  openValues: string[]
  toggle: (value: string) => void
  type: 'single' | 'multiple'
} | null>(null)

function useAccordionContext() {
  const context = useContext(AccordionContext)
  if (!context) {
    throw new Error('Accordion components must be used within Accordion')
  }
  return context
}

export function AccordionItem({ value, children, className, disabled }: AccordionItemProps) {
  const { openValues, toggle, type } = useAccordionContext()
  const isOpen = openValues.includes(value)
  
  return (
    <div className={cn('border border-gray-200 rounded-lg overflow-hidden', disabled && 'opacity-50', className)}>
      {React.Children.map(children, child => {
        if (!React.isValidElement(child)) return child
        return React.cloneElement(child, { value, isOpen, disabled, onToggle: () => !disabled && toggle(value) })
      })}
    </div>
  )
}

export function AccordionTrigger({ children, className }: AccordionTriggerProps) {
  const { value, isOpen, onToggle, disabled } = React.useContext(AccordionContext) as any
  
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      className={cn(
        'flex w-full items-center justify-between px-4 py-4 text-left font-medium text-gray-900',
        'hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-inset',
        'disabled:opacity-50 disabled:pointer-events-none',
        className
      )}
      aria-expanded={isOpen}
      aria-controls={`accordion-content-${value}`}
    >
      {children}
      <ChevronDownIcon className={cn('h-5 w-5 text-gray-400 transition-transform', isOpen && 'rotate-180')} />
    </button>
  )
}

export function AccordionContent({ children, className }: AccordionContentProps) {
  const { value, isOpen } = React.useContext(AccordionContext) as any
  
  return (
    <div
      id={`accordion-content-${value}`}
      role="region"
      aria-labelledby={`accordion-trigger-${value}`}
      className={cn('overflow-hidden transition-all duration-200', !isOpen && 'h-0', className)}
    >
      <div className="px-4 pb-4 text-gray-600">{children}</div>
    </div>
  )
}