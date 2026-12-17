'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { common, createLowlight } from 'lowlight'
import { forwardRef, useCallback, useState, useEffect, useRef, RefObject } from 'react'
import { cn } from '@/lib/utils/cn'
import { Button } from './Button'
import { Input } from './Input'
import {
  BoldIcon,
  ItalicIcon,
  StrikeIcon,
  CodeIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  BulletListIcon,
  NumberedListIcon,
  QuoteIcon,
  LinkIcon,
  ImageIcon,
  UndoIcon,
  RedoIcon,
  CheckIcon,
  XIcon,
} from './icons'

// Create lowlight instance for syntax highlighting
const lowlight = createLowlight(common)

export interface RichTextEditorProps {
  value?: string
  onChange?: (value: string, html: string, json: unknown) => void
  placeholder?: string
  editable?: boolean
  outputFormat?: 'html' | 'json' | 'both'
  className?: string
  maxChars?: number
  showCharCount?: boolean
  autoFocus?: boolean
}

interface ToolbarButtonProps {
  onClick: () => void
  isActive?: boolean
  disabled?: boolean
  children: React.ReactNode
  title: string
  className?: string
}

function ToolbarButton({ onClick, isActive, disabled, children, title, className }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        'p-2 rounded-lg transition-colors',
        'hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        isActive && 'bg-indigo-100 text-indigo-600',
        !isActive && 'text-gray-600 hover:text-gray-900',
        className
      )}
      aria-pressed={isActive}
      aria-label={title}
    >
      {children}
    </button>
  )
}

function ToolbarSeparator() {
  return <div className="w-px h-6 bg-gray-200 mx-1" aria-hidden="true" />
}

export const RichTextEditor = forwardRef<HTMLDivElement, RichTextEditorProps>(
  (
    {
      value = '',
      onChange,
      placeholder = 'Start writing...',
      editable = true,
      outputFormat = 'both',
      className,
      maxChars,
      showCharCount = true,
      autoFocus = false,
    },
    ref
  ) => {
    const [charCount, setCharCount] = useState(0)
    const [showLinkInput, setShowLinkInput] = useState(false)
    const [linkUrl, setLinkUrl] = useState('')
    const [linkText, setLinkText] = useState('')
    const [linkTargetIndex, setLinkTargetIndex] = useState(-1)
    const linkInputRef = useRef<HTMLInputElement>(null)

    const editor = useEditor({
      extensions: [
        StarterKit.configure({
          codeBlock: false, // We'll use CodeBlockLowlight instead
        }),
        Placeholder.configure({
          placeholder,
        }),
        Link.configure({
          openOnClick: false,
          HTMLAttributes: {
            class: 'text-indigo-600 underline hover:text-indigo-800',
            target: '_blank',
            rel: 'noopener noreferrer',
          },
        }),
        Image.configure({
          HTMLAttributes: {
            class: 'rounded-lg max-w-full h-auto',
          },
        }),
        CodeBlockLowlight.configure({
          lowlight,
        }),
        TaskList.configure(),
        TaskItem.configure({
          nested: true,
        }),
      ],
      content: value,
      editable,
      autofocus: autoFocus,
      onUpdate: ({ editor }) => {
        if (onChange) {
          const html = editor.getHTML()
          const json = editor.getJSON()
          const text = editor.getText()
          onChange(text, html, json)
        }
        if (showCharCount || maxChars) {
          setCharCount(editor.getText().length)
        }
      },
      editorProps: {
        attributes: {
          class: 'prose prose-sm max-w-none focus:outline-none min-h-[200px] p-4',
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-label': 'Rich text editor',
        },
      },
    })

    // Handle link input focus
    useEffect(() => {
      if (showLinkInput && linkInputRef.current) {
        linkInputRef.current.focus()
      }
    }, [showLinkInput])

    // Handle keyboard shortcuts for link input
    const handleLinkKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        handleAddLink()
      } else if (e.key === 'Escape') {
        setShowLinkInput(false)
        setLinkUrl('')
        setLinkText('')
        editor?.commands.focus()
      }
    }

    const handleAddLink = () => {
      if (editor && linkUrl) {
        editor.chain().focus().setLink({ href: linkUrl }).run()
        if (linkText) {
          // Replace the link text if provided
          editor.chain().focus().setLink({ href: linkUrl }).run()
        }
      }
      setShowLinkInput(false)
      setLinkUrl('')
      setLinkText('')
      editor?.commands.focus()
    }

    const handleImageAdd = () => {
      const url = prompt('Enter image URL:')
      if (url && editor) {
        editor.chain().focus().setImage({ src: url }).run()
      }
    }

    const handleCodeBlock = () => {
      editor?.chain().focus().toggleCodeBlock().run()
    }

    const handleTaskList = () => {
      editor?.chain().focus().toggleTaskList().run()
    }

    const handleHeading = (level: 1 | 2 | 3) => {
      editor?.chain().focus().toggleHeading({ level }).run()
    }

    const handleFormat = (format: 'bold' | 'italic' | 'strike' | 'code') => {
      const chain = editor?.chain().focus()
      if (!chain) return
      const c = chain as any
      switch (format) {
        case 'bold': c.bold().run(); break
        case 'italic': c.italic().run(); break
        case 'strike': c.strike().run(); break
        case 'code': c.code().run(); break
      }
    }

    const handleList = (type: 'bulletList' | 'orderedList') => {
      const chain = editor?.chain().focus()
      if (!chain) return
      const c = chain as any
      if (type === 'bulletList') c.bulletList().run()
      else if (type === 'orderedList') c.orderedList().run()
    }

    const handleQuote = () => {
      editor?.chain().focus().toggleBlockquote().run()
    }

    const handleUndo = () => {
      editor?.commands.undo()
    }

    const handleRedo = () => {
      editor?.commands.redo()
    }

    const handleLinkClick = (href: string) => {
      window.open(href, '_blank')
    }

    if (!editor) {
      return (
        <div ref={ref} className={cn('border border-gray-300 rounded-lg bg-gray-50', className)}>
          <div className="p-4 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-4" />
            <div className="h-32 bg-gray-200 rounded" />
          </div>
        </div>
      )
    }

    const isLinkActive = editor.isActive('link')
    const linkAttributes = editor.getAttributes('link')
    const currentLinkHref = linkAttributes.href

    return (
      <div ref={ref} className={cn('border border-gray-300 rounded-lg bg-white', className)}>
        {/* Toolbar */}
        <div className="border-b border-gray-200 p-2 flex flex-wrap gap-1 bg-gray-50 rounded-t-lg">
          {/* Undo/Redo */}
          <ToolbarButton onClick={handleUndo} disabled={!editor.can().undo()} title="Undo (Ctrl+Z)">
            <UndoIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton onClick={handleRedo} disabled={!editor.can().redo()} title="Redo (Ctrl+Shift+Z)">
            <RedoIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarSeparator />

          {/* Headings */}
          <div className="relative inline-block" role="group" aria-label="Heading level">
            <button
              type="button"
              className={cn(
                'px-3 py-2 rounded-lg transition-colors text-sm font-medium',
                'hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500',
                editor.isActive('heading', { level: 1 }) || editor.isActive('heading', { level: 2 }) || editor.isActive('heading', { level: 3 })
                  ? 'bg-indigo-100 text-indigo-600'
                  : 'text-gray-600 hover:text-gray-900'
              )}
              aria-haspopup="true"
              aria-expanded={false}
            >
              H<span className="text-xs">2</span>
            </button>
          </div>
          <ToolbarButton
            onClick={() => handleHeading(1)}
            isActive={editor.isActive('heading', { level: 1 })}
            title="Heading 1"
          >
            <Heading1Icon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => handleHeading(2)}
            isActive={editor.isActive('heading', { level: 2 })}
            title="Heading 2"
          >
            <Heading2Icon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => handleHeading(3)}
            isActive={editor.isActive('heading', { level: 3 })}
            title="Heading 3"
          >
            <Heading3Icon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarSeparator />

          {/* Text formatting */}
          <ToolbarButton
            onClick={() => handleFormat('bold')}
            isActive={editor.isActive('bold')}
            title="Bold (Ctrl+B)"
          >
            <BoldIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => handleFormat('italic')}
            isActive={editor.isActive('italic')}
            title="Italic (Ctrl+I)"
          >
            <ItalicIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => handleFormat('strike')}
            isActive={editor.isActive('strike')}
            title="Strikethrough"
          >
            <StrikeIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => handleFormat('code')}
            isActive={editor.isActive('inlineCode')}
            title="Inline Code"
          >
            <CodeIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarSeparator />

          {/* Lists */}
          <ToolbarButton
            onClick={() => handleList('bulletList')}
            isActive={editor.isActive('bulletList')}
            title="Bullet List"
          >
            <BulletListIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => handleList('orderedList')}
            isActive={editor.isActive('orderedList')}
            title="Numbered List"
          >
            <NumberedListIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={handleTaskList}
            isActive={editor.isActive('taskList')}
            title="Task List"
          >
            <CheckIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarSeparator />

          {/* Quote & Code Block */}
          <ToolbarButton
            onClick={handleQuote}
            isActive={editor.isActive('blockquote')}
            title="Blockquote"
          >
            <QuoteIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={handleCodeBlock}
            isActive={editor.isActive('codeBlock')}
            title="Code Block"
          >
            <CodeIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarSeparator />

          {/* Link & Image */}
          <ToolbarButton
            onClick={() => {
              if (isLinkActive && currentLinkHref) {
                setLinkUrl(currentLinkHref)
                setShowLinkInput(true)
              } else {
                setShowLinkInput(true)
              }
            }}
            isActive={isLinkActive}
            title="Add/Edit Link"
          >
            <LinkIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton onClick={handleImageAdd} title="Add Image">
            <ImageIcon className="h-4 w-4" />
          </ToolbarButton>
        </div>

        {/* Link Input Overlay */}
        {showLinkInput && (
          <div className="absolute z-10 top-0 left-0 right-0 bottom-0 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg p-4 w-full max-w-md shadow-xl">
              <h4 className="font-medium text-gray-900 mb-3">Add Link</h4>
              <Input
                ref={linkInputRef}
                label="URL"
                placeholder="https://example.com"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={handleLinkKeyDown}
                autoFocus
              />
              <div className="flex justify-end gap-2 mt-4">
                <Button variant="ghost" size="sm" onClick={() => setShowLinkInput(false)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={handleAddLink} disabled={!linkUrl}>
                  {isLinkActive ? 'Update' : 'Add'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Editor Toolbar */}
        <div className="border-b border-gray-200 bg-gray-50 p-2 rounded-t-lg">
          <div className="flex flex-wrap items-center gap-1">
            <ToolbarButton
              onClick={() => handleFormat('bold')}
              isActive={editor.isActive('bold')}
              title="Bold"
            >
              <BoldIcon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => handleFormat('italic')}
              isActive={editor.isActive('italic')}
              title="Italic"
            >
              <ItalicIcon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => handleFormat('strike')}
              isActive={editor.isActive('strike')}
              title="Strikethrough"
            >
              <StrikeIcon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => handleFormat('code')}
              isActive={editor.isActive('code')}
              title="Inline Code"
            >
              <CodeIcon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarSeparator />
            <ToolbarButton
              onClick={() => handleHeading(1)}
              isActive={editor.isActive('heading', { level: 1 })}
              title="Heading 1"
            >
              <Heading1Icon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => handleHeading(2)}
              isActive={editor.isActive('heading', { level: 2 })}
              title="Heading 2"
            >
              <Heading2Icon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => handleHeading(3)}
              isActive={editor.isActive('heading', { level: 3 })}
              title="Heading 3"
            >
              <Heading3Icon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarSeparator />
            <ToolbarButton
              onClick={() => handleList('bulletList')}
              isActive={editor.isActive('bulletList')}
              title="Bullet List"
            >
              <BulletListIcon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => handleList('orderedList')}
              isActive={editor.isActive('orderedList')}
              title="Numbered List"
            >
              <NumberedListIcon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarSeparator />
            <ToolbarButton
              onClick={() => {
                if (isLinkActive) {
                  editor.chain().focus().unsetLink().run()
                } else {
                  setLinkUrl('')
                  setShowLinkInput(true)
                }
              }}
              isActive={isLinkActive}
              title={isLinkActive ? 'Remove Link' : 'Add Link'}
            >
              <LinkIcon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => {
                setShowLinkInput(false)
                setLinkUrl('')
                setLinkText('')
                setLinkTargetIndex(-1)
                editor.chain().focus().setImage({ src: linkUrl, alt: linkText }).run()
              }}
              title="Add Image"
            >
              <ImageIcon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarSeparator />
            <ToolbarButton
              onClick={handleUndo}
              disabled={!editor?.can().undo()}
              title="Undo"
            >
              <UndoIcon className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={handleRedo}
              disabled={!editor?.can().redo()}
              title="Redo"
            >
              <RedoIcon className="h-4 w-4" />
            </ToolbarButton>
          </div>
        </div>

        {/* Editor Content */}
        <div className="relative">
          <EditorContent editor={editor} className="prose prose-sm max-w-none min-h-[200px] p-4" />
        </div>

        {/* Character Count */}
        {(showCharCount || maxChars) && (
          <div className="border-t border-gray-200 px-4 py-2 flex items-center justify-between bg-gray-50 rounded-b-lg">
            <span className="text-sm text-gray-500">
              {charCount} character{charCount !== 1 ? 's' : ''}
              {maxChars && ` / ${maxChars.toLocaleString()}`}
            </span>
            {maxChars && charCount > maxChars && (
              <span className="text-sm text-red-600 font-medium">
                Exceeds limit by {charCount - maxChars} character{charCount - maxChars !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        )}
      </div>
    )
  }
)

RichTextEditor.displayName = 'RichTextEditor'

// Helper function to convert TipTap JSON to HTML
export function tiptapJsonToHtml(json: unknown): string {
  if (!json) return ''
  // This would require a serializer - for now return empty string
  // In production, use @tiptap/html or similar
  return ''
}

// Helper function to extract plain text from TipTap JSON
export function tiptapJsonToText(json: unknown): string {
  if (!json) return ''
  
  function extractText(node: unknown): string {
    if (typeof node === 'string') return node
    if (!node || typeof node !== 'object') return ''
    
    const obj = node as Record<string, unknown>
    if (obj.type === 'text' && typeof obj.text === 'string') return obj.text
    
    if (Array.isArray(obj.content)) {
      return obj.content.map(extractText).join('')
    }
    
    return ''
  }
  
  return extractText(json)
}

// Helper function to get word count
export function getWordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

// Helper function to get reading time
export function getReadingTime(text: string, wordsPerMinute = 200): number {
  const words = getWordCount(text)
  return Math.ceil(words / wordsPerMinute)
}