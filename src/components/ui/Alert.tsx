import { forwardRef } from 'react'
import { cn } from '@/lib/utils/cn'
import { AlertCircleIcon, CheckCircleIcon, InfoIcon, ExclamationTriangleIcon, XIcon } from './icons'

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'
  dismissible?: boolean
  onDismiss?: () => void
}

const variantStyles = {
  default: 'bg-gray-50 border-gray-200 text-gray-800',
  destructive: 'bg-red-50 border-red-200 text-red-800',
  success: 'bg-green-50 border-green-200 text-green-800',
  warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  info: 'bg-blue-50 border-blue-200 text-blue-800',
}

const variantIcons = {
  default: <AlertCircleIcon className="h-4 w-4" />,
  destructive: <AlertCircleIcon className="h-4 w-4" />,
  success: <CheckCircleIcon className="h-4 w-4" />,
  warning: <ExclamationTriangleIcon className="h-4 w-4" />,
  info: <InfoIcon className="h-4 w-4" />,
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant = 'default', dismissible = false, onDismiss, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'relative flex items-start gap-3 p-4 rounded-lg border',
          variantStyles[variant],
          className
        )}
        role="alert"
        {...props}
      >
        <div className="flex-shrink-0 mt-0.5" aria-hidden="true">
          {variantIcons[variant]}
        </div>
        <div className="flex-1 min-w-0 text-sm">
          {children}
        </div>
        {dismissible && (
          <button
            type="button"
            onClick={onDismiss}
            className="flex-shrink-0 text-current opacity-50 hover:opacity-75 transition-opacity"
            aria-label="Dismiss"
          >
            <XIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    )
  }
)

Alert.displayName = 'Alert'