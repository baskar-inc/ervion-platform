'use client'

import { useState, useRef, useEffect, TextareaHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils/cn'

export interface CodeEditorProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  language?: string
  theme?: 'light' | 'dark'
  readOnly?: boolean
  showLineNumbers?: boolean
  placeholder?: string
}

export const CodeEditor = forwardRef<HTMLTextAreaElement, CodeEditorProps>(
  ({ className, language = 'text', theme = 'light', readOnly, showLineNumbers = true, placeholder, ...props }, ref) => {
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)
    const [value, setValue] = useState(() => {
      const initialValue = props.value ?? props.defaultValue ?? ''
      return typeof initialValue === 'string' ? initialValue : String(initialValue)
    })
    const [scrollPosition, setScrollPosition] = useState({ top: 0, left: 0 })
    
    // Merge external ref with internal ref
    const setRef = (el: HTMLTextAreaElement | null) => {
      textareaRef.current = el
      if (ref) {
        if (typeof ref === 'function') {
          ref(el)
        } else {
          ref.current = el
        }
      }
    }
    
    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newValue = e.target.value
      setValue(newValue)
      props.onChange?.(e)
    }
    
    useEffect(() => {
      if (props.value !== undefined) {
        setValue(typeof props.value === 'string' ? props.value : String(props.value))
      }
    }, [props.value])
    
    const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
      const target = e.currentTarget
      setScrollPosition({ top: target.scrollTop, left: target.scrollLeft })
    }
    
    const lines = value.split('\n')
    const lineCount = lines.length
    
    return (
      <div className={cn('relative border border-gray-300 rounded-lg overflow-hidden font-mono text-sm', className)}>
        {showLineNumbers && (
          <div
            className="absolute left-0 top-0 bottom-0 w-12 bg-gray-50 border-r border-gray-200 flex flex-col items-center justify-start px-2 py-2 overflow-hidden select-none"
            aria-hidden="true"
          >
            {Array.from({ length: Math.max(lineCount, 1) }, (_, i) => (
              <div key={i} className="h-5 leading-5 text-gray-400 text-right w-full pr-2">
                {i + 1}
              </div>
            ))}
          </div>
        )}
        <textarea
          ref={setRef}
          value={value}
          onChange={handleChange}
          onScroll={handleScroll}
          readOnly={readOnly}
          placeholder={placeholder}
          className={cn(
            'w-full min-h-[200px] p-4 bg-white resize-none outline-none',
            'placeholder:text-gray-400',
            showLineNumbers ? 'pl-16' : '',
            readOnly && 'bg-gray-50 cursor-not-allowed',
            theme === 'dark' && 'bg-gray-900 text-gray-100 placeholder:text-gray-500'
          )}
          spellCheck={false}
          {...props}
        />
      </div>
    )
  }
)
CodeEditor.displayName = 'CodeEditor'

const LANGUAGE_KEYWORDS: Record<string, string[]> = {
  javascript: [
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do',
    'switch', 'case', 'break', 'continue', 'try', 'catch', 'finally', 'throw',
    'class', 'extends', 'new', 'this', 'super', 'import', 'export', 'from',
    'async', 'await', 'Promise', 'console', 'log', 'error', 'warn', 'typeof',
    'instanceof', 'null', 'undefined', 'true', 'false', 'NaN', 'Infinity'
  ],
  typescript: [
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do',
    'switch', 'case', 'break', 'continue', 'try', 'catch', 'finally', 'throw',
    'class', 'extends', 'new', 'this', 'super', 'import', 'export', 'from',
    'async', 'await', 'Promise', 'console', 'log', 'error', 'warn', 'typeof',
    'instanceof', 'null', 'undefined', 'true', 'false', 'NaN', 'Infinity',
    'interface', 'type', 'enum', 'namespace', 'declare', 'abstract', 'implements',
    'public', 'private', 'protected', 'readonly', 'static', 'get', 'set'
  ],
  python: [
    'def', 'class', 'if', 'elif', 'else', 'for', 'while', 'break', 'continue',
    'return', 'try', 'except', 'finally', 'raise', 'import', 'from', 'as',
    'with', 'as', 'lambda', 'yield', 'global', 'nonlocal', 'assert', 'del',
    'pass', 'None', 'True', 'False', 'and', 'or', 'not', 'in', 'is', 'async', 'await'
  ],
  java: [
    'public', 'private', 'protected', 'class', 'interface', 'extends', 'implements',
    'static', 'final', 'void', 'return', 'if', 'else', 'for', 'while', 'do',
    'switch', 'case', 'break', 'continue', 'try', 'catch', 'finally', 'throw',
    'new', 'this', 'super', 'import', 'package', 'abstract', 'native', 'synchronized',
    'volatile', 'transient', 'strictfp', 'true', 'false', 'null'
  ],
  cpp: [
    'int', 'float', 'double', 'char', 'bool', 'void', 'class', 'struct', 'public',
    'private', 'protected', 'static', 'virtual', 'const', 'volatile', 'friend',
    'template', 'typename', 'namespace', 'using', 'if', 'else', 'for', 'while',
    'do', 'switch', 'case', 'break', 'continue', 'return', 'try', 'catch', 'throw',
    'new', 'delete', 'this', 'operator', 'true', 'false', 'nullptr'
  ],
}

function highlightCode(code: string, language: string): string {
  const keywords = LANGUAGE_KEYWORDS[language] || []
  const keywordPattern = new RegExp(`\\b(${keywords.join('|')})\\b`, 'g')
  const stringPattern = /("([^"\\]|\\.)*"|'([^'\\]|\\.)*')/g
  const commentPattern = /(\/\/.*|\/\*[\s\S]*?\*\/)/g
  const numberPattern = /\b\d+(\.\d+)?\b/g
  
  let highlighted = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(commentPattern, '<span class="text-gray-400 italic">$1</span>')
    .replace(stringPattern, '<span class="text-green-600">$1</span>')
    .replace(numberPattern, '<span class="text-yellow-600">$1</span>')
    .replace(keywordPattern, '<span class="text-purple-600 font-medium">$1</span>')
  
  return highlighted
}

export function CodePreview({ code, language = 'text' }: { code: string; language?: string }) {
  const highlighted = highlightCode(code, language)
  
  return (
    <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto font-mono text-sm text-gray-100">
      <pre className="whitespace-pre-wrap">{/* @html */ highlighted}</pre>
    </div>
  )
}